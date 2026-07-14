import {
  Horizon,
  TransactionBuilder,
  Networks,
  Operation,
  Asset as StellarAsset,
  Memo,
  BASE_FEE as STELLAR_BASE_FEE,
} from 'stellar-sdk';
import { HORIZON_URL, NETWORK_PASSPHRASE } from './config';
import type { Asset } from '@stellar-paylink/sdk';

const server = new Horizon.Server(HORIZON_URL);

export function buildStellarAsset(asset: Asset): StellarAsset {
  if (asset.code === 'XLM') return StellarAsset.native();
  if (!asset.issuer) {
    throw new Error(`Issuer is required for asset ${asset.code}`);
  }
  return new StellarAsset(asset.code, asset.issuer);
}

export interface BuildPaymentTxOptions {
  sourcePublicKey: string;
  destination: string;
  asset: Asset;
  amount: string;
  memo?: string;
}

export async function buildPaymentTransaction(
  opts: BuildPaymentTxOptions
): Promise<string> {
  const account = await server.loadAccount(opts.sourcePublicKey);
  const stellarAsset = buildStellarAsset(opts.asset);

  const builder = new TransactionBuilder(account, {
    fee: STELLAR_BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  builder.addOperation(
    Operation.payment({
      destination: opts.destination,
      asset: stellarAsset,
      amount: opts.amount,
    })
  );

  if (opts.memo) {
    builder.addMemo(Memo.text(opts.memo));
  }

  builder.setTimeout(180); // 3 minutes

  const tx = builder.build();
  return tx.toXDR();
}

export async function submitSignedTransaction(
  signedXdr: string
): Promise<Horizon.HorizonApi.SubmitTransactionResponse> {
  const { TransactionBuilder } = await import('stellar-sdk');
  const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  return server.submitTransaction(tx);
}

export async function getTransactionStatus(txHash: string) {
  try {
    const tx = await server.transactions().transaction(txHash).call();
    return {
      found: true,
      successful: tx.successful,
      ledger: tx.ledger_attr,
      createdAt: tx.created_at,
    };
  } catch {
    return { found: false, successful: false };
  }
}

export interface AccountBalance {
  asset: string;
  issuer?: string;
  balance: string;
}

export async function getAccountBalance(
  publicKey: string
): Promise<AccountBalance[]> {
  const account = await server.loadAccount(publicKey);
  return account.balances.map((b) => ({
    asset: b.asset_type === 'native' ? 'XLM' : `${(b as any).asset_code}`,
    issuer: b.asset_type === 'native' ? undefined : (b as any).asset_issuer,
    balance: b.balance,
  }));
}

/**
 * Checks whether an account already has a trustline (or is the issuer/native)
 * for the given asset. Non-native assets require an explicit trustline before
 * they can be received or sent.
 */
export async function hasTrustline(
  publicKey: string,
  asset: Asset
): Promise<boolean> {
  if (asset.code === 'XLM') return true;
  const balances = await getAccountBalance(publicKey);
  return balances.some((b) => b.asset === asset.code && b.issuer === asset.issuer);
}

export async function getAssetBalance(
  publicKey: string,
  asset: Asset
): Promise<string | null> {
  const balances = await getAccountBalance(publicKey);
  const match = balances.find((b) =>
    asset.code === 'XLM' ? b.asset === 'XLM' : b.asset === asset.code && b.issuer === asset.issuer
  );
  return match?.balance ?? null;
}

/**
 * Builds an unsigned changeTrust transaction that establishes a trustline
 * for a non-native asset. Must be signed by the account owner.
 */
export async function buildTrustlineTransaction(
  sourcePublicKey: string,
  asset: Asset
): Promise<string> {
  if (asset.code === 'XLM') {
    throw new Error('XLM does not require a trustline.');
  }
  if (!asset.issuer) {
    throw new Error(`Issuer is required to establish a trustline for ${asset.code}.`);
  }

  const account = await server.loadAccount(sourcePublicKey);
  const stellarAsset = buildStellarAsset(asset);

  const builder = new TransactionBuilder(account, {
    fee: STELLAR_BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  builder.addOperation(Operation.changeTrust({ asset: stellarAsset }));
  builder.setTimeout(180);

  return builder.build().toXDR();
}
