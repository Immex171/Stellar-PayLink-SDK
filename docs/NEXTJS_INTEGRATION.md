# Next.js Integration Guide

This guide shows how to add Stellar PayLink SDK to an existing Next.js app with
Freighter wallet checkout on Stellar testnet.

## 1. Install the SDK

Install the SDK in your Next.js app:

```bash
npm install @stellar-paylink/sdk stellar-sdk
```

If your app does not already have a wallet adapter, add a small Freighter helper
in `lib/stellar/wallet.ts`:

```typescript
export interface WalletInfo {
  address: string;
  network: string;
}

declare global {
  interface Window {
    freighter?: {
      isConnected: () => Promise<boolean>;
      getPublicKey: () => Promise<string>;
      getNetwork: () => Promise<string>;
      signTransaction: (
        xdr: string,
        opts?: { networkPassphrase?: string }
      ) => Promise<string>;
    };
  }
}

export async function connectWallet(): Promise<WalletInfo> {
  if (typeof window === 'undefined' || !window.freighter) {
    throw new Error('Freighter wallet is not installed.');
  }

  const address = await window.freighter.getPublicKey();
  const network = await window.freighter.getNetwork();
  return { address, network };
}

export async function signWithFreighter(
  xdr: string,
  networkPassphrase: string
): Promise<string> {
  if (typeof window === 'undefined' || !window.freighter) {
    throw new Error('Freighter wallet is not installed.');
  }

  return window.freighter.signTransaction(xdr, { networkPassphrase });
}
```

## 2. Configure Stellar testnet

Create `lib/stellar/config.ts`:

```typescript
export const STELLAR_NETWORK =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK === 'mainnet'
    ? 'mainnet'
    : 'testnet';

export const HORIZON_URL =
  STELLAR_NETWORK === 'mainnet'
    ? 'https://horizon.stellar.org'
    : 'https://horizon-testnet.stellar.org';

export const NETWORK_PASSPHRASE =
  STELLAR_NETWORK === 'mainnet'
    ? 'Public Global Stellar Network ; September 2015'
    : 'Test SDF Network ; September 2015';
```

Use testnet while developing:

```bash
NEXT_PUBLIC_STELLAR_NETWORK=testnet
```

## 3. Create a payment link

Use a Server Component, route handler, or server action to create links from
trusted data. The simplest client-side demo looks like this:

```typescript
import {
  USDC_ISSUER_TESTNET,
  buildAsset,
  createPayLink,
} from '@stellar-paylink/sdk';

const { url, paymentRequest } = createPayLink({
  recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
  amount: '25.50',
  asset: buildAsset('USDC', USDC_ISSUER_TESTNET),
  memo: 'order-1001',
  description: 'Testnet checkout order',
  expiresAt: new Date(Date.now() + 15 * 60 * 1000),
});

console.log(paymentRequest.id, url);
```

For production, create payment links on the server so recipient, amount, asset,
and expiry come from your own order or invoice records rather than user-edited
browser state.

## 4. Build a checkout page

Create `app/pay/[id]/page.tsx` or adapt your own route. The checkout page parses
the current URL, validates the payment request, connects Freighter, builds a
Stellar transaction, asks the wallet to sign, and submits the signed XDR.

```tsx
'use client';

import { useMemo, useState } from 'react';
import { formatPaymentAmount, parsePayLink } from '@stellar-paylink/sdk';
import {
  Asset as StellarAsset,
  BASE_FEE,
  Horizon,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from 'stellar-sdk';
import { HORIZON_URL, NETWORK_PASSPHRASE } from '@/lib/stellar/config';
import { connectWallet, signWithFreighter } from '@/lib/stellar/wallet';

const server = new Horizon.Server(HORIZON_URL);

function toStellarAsset(asset: { code: string; issuer?: string }) {
  if (asset.code === 'XLM') return StellarAsset.native();
  if (!asset.issuer) throw new Error(`Issuer is required for ${asset.code}`);
  return new StellarAsset(asset.code, asset.issuer);
}

export default function CheckoutPage() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>(
    'idle'
  );
  const [message, setMessage] = useState<string>('');

  const parsed = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return parsePayLink(window.location.href);
  }, []);

  async function pay() {
    if (!parsed?.valid || !parsed.paymentRequest) {
      setStatus('error');
      setMessage(parsed?.errors.join(', ') || 'Invalid payment link.');
      return;
    }

    setStatus('pending');

    try {
      const request = parsed.paymentRequest;
      const wallet = await connectWallet();
      const account = await server.loadAccount(wallet.address);
      const tx = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase:
          NETWORK_PASSPHRASE || Networks.TESTNET,
      })
        .addOperation(
          Operation.payment({
            destination: request.recipient,
            asset: toStellarAsset(request.asset),
            amount: request.amount,
          })
        );

      if (request.memo) {
        tx.addMemo(Memo.text(request.memo));
      }

      const built = tx.setTimeout(180).build();
      const signedXdr = await signWithFreighter(
        built.toXDR(),
        NETWORK_PASSPHRASE
      );
      const signed = TransactionBuilder.fromXDR(
        signedXdr,
        NETWORK_PASSPHRASE
      );
      const result = await server.submitTransaction(signed);

      setStatus('success');
      setMessage(`Payment submitted: ${result.hash}`);
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Payment failed.');
    }
  }

  if (!parsed?.valid || !parsed.paymentRequest) {
    return <main>Invalid payment link.</main>;
  }

  const request = parsed.paymentRequest;

  return (
    <main>
      <h1>Pay with Stellar</h1>
      <p>{formatPaymentAmount(request.amount, request.asset)}</p>
      <p>Recipient: {request.recipient}</p>
      {request.memo && <p>Memo: {request.memo}</p>}
      <button disabled={status === 'pending'} onClick={pay}>
        {status === 'pending' ? 'Submitting...' : 'Pay with Freighter'}
      </button>
      {message && <p>{message}</p>}
    </main>
  );
}
```

In a production app, split the transaction builder into a route handler so the
server can re-check the order amount and destination immediately before signing.

## 5. Handle success and failure

At minimum, handle these states in the checkout UI:

| State | Recommended behavior |
|---|---|
| Invalid link | Show the parse errors and do not render the pay button. |
| Expired link | Ask the payer to request a fresh payment link. |
| Wallet missing | Link to https://freighter.app and keep payment details visible. |
| Wrong network | Ask the payer to switch Freighter to testnet or mainnet. |
| User rejected | Keep the pay button enabled so the payer can retry. |
| Horizon failure | Show the error and keep the payment request visible for support. |
| Success | Show the transaction hash and a Stellar Expert explorer link. |

Preserve the transaction hash after success. It is the audit trail that lets the
merchant, payer, and support team verify settlement on Stellar.

## 6. Test on Stellar testnet

Use Stellar testnet before touching mainnet:

1. Create or reset test accounts with Friendbot.
2. Add a USDC trustline when testing non-XLM assets.
3. Generate a payment link with a small amount.
4. Open the link in a browser with Freighter installed.
5. Confirm Freighter is on testnet.
6. Submit the transaction and verify the hash on Stellar Expert testnet.

For automated checks, keep SDK tests separate from live Horizon tests. Unit tests
should cover `createPayLink()`, `parsePayLink()`, expiry handling, and formatting.
Live testnet checks should be opt-in because Friendbot and Horizon availability
can vary.
