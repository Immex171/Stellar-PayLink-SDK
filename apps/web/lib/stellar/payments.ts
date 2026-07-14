import {
  buildPaymentTransaction,
  buildTrustlineTransaction,
  submitSignedTransaction,
  hasTrustline,
  getAssetBalance,
} from './transaction';
import { signTransaction } from './wallet';
import { NETWORK_PASSPHRASE } from './config';
import { getExplorerLink } from './explorer';
import type { Asset } from '@stellar-paylink/sdk';

export { hasTrustline, getAssetBalance, getAccountBalance } from './transaction';

export class InsufficientBalanceError extends Error {
  constructor(public asset: string, public required: string, public available: string) {
    super(
      `Insufficient ${asset} balance. Need ${required}, but only ${available} is available.`
    );
    this.name = 'InsufficientBalanceError';
  }
}

/**
 * Establishes a trustline for a non-native asset by building, signing (via
 * Freighter), and submitting a changeTrust transaction. Returns the tx hash.
 */
export async function addTrustline(
  sourcePublicKey: string,
  asset: Asset
): Promise<string> {
  const xdr = await buildTrustlineTransaction(sourcePublicKey, asset);
  const signedXdr = await signTransaction(xdr, NETWORK_PASSPHRASE);
  const result = await submitSignedTransaction(signedXdr);

  if (!result.hash) {
    throw new Error('Trustline transaction submitted but no hash returned.');
  }

  return result.hash;
}

/**
 * Checks that the source account has enough of the given asset to cover
 * amount, throwing InsufficientBalanceError with the shortfall if not.
 */
export async function assertSufficientBalance(
  sourcePublicKey: string,
  asset: Asset,
  amount: string
): Promise<void> {
  const balance = await getAssetBalance(sourcePublicKey, asset);
  if (balance === null || parseFloat(balance) < parseFloat(amount)) {
    throw new InsufficientBalanceError(asset.code, amount, balance ?? '0');
  }
}

export interface SendXlmPaymentOptions {
  sourcePublicKey: string;
  destination: string;
  amount: string;
  memo?: string;
}

export interface SendAssetPaymentOptions {
  sourcePublicKey: string;
  destination: string;
  amount: string;
  asset: Asset;
  memo?: string;
}

/**
 * Build, sign (via Freighter), and submit an XLM payment transaction.
 * Returns the transaction hash on success.
 */
export async function sendXlmPayment(
  opts: SendXlmPaymentOptions
): Promise<string> {
  return sendAssetPayment({
    ...opts,
    asset: { type: 'XLM', code: 'XLM' },
  });
}

/**
 * Build, sign (via Freighter), and submit a payment transaction for any
 * Stellar asset. Returns the transaction hash on success.
 */
export async function sendAssetPayment(
  opts: SendAssetPaymentOptions
): Promise<string> {
  const xdr = await buildPaymentTransaction({
    sourcePublicKey: opts.sourcePublicKey,
    destination: opts.destination,
    asset: opts.asset,
    amount: opts.amount,
    memo: opts.memo,
  });

  const signedXdr = await signTransaction(xdr, NETWORK_PASSPHRASE);
  const result = await submitSignedTransaction(signedXdr);

  if (!result.hash) {
    throw new Error('Transaction submitted but no hash returned.');
  }

  return result.hash;
}

export async function getPaymentHistory(
  publicKey: string,
  limit = 20
): Promise<
  {
    id: string;
    hash: string;
    amount: string;
    assetCode: string;
    from: string;
    to: string;
    memo?: string;
    createdAt: string;
    successful: boolean;
    explorerLink: string;
  }[]
> {
  const { Horizon } = await import('stellar-sdk');
  const { HORIZON_URL } = await import('./config');
  const server = new Horizon.Server(HORIZON_URL);

  const payments = await server
    .payments()
    .forAccount(publicKey)
    .limit(limit)
    .order('desc')
    .call();

  return payments.records
    .filter((p: any) => p.type === 'payment')
    .map((p: any) => ({
      id: p.id,
      hash: p.transaction_hash,
      amount: p.amount,
      assetCode: p.asset_type === 'native' ? 'XLM' : p.asset_code,
      from: p.from,
      to: p.to,
      memo: undefined,
      createdAt: p.created_at,
      successful: true,
      explorerLink: getExplorerLink(p.transaction_hash),
    }));
}

export { getExplorerLink };
