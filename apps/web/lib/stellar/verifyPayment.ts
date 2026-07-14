import { Horizon } from 'stellar-sdk';
import { HORIZON_URL } from './config';
import type { Asset } from '@stellar-paylink/sdk';

const server = new Horizon.Server(HORIZON_URL);

export interface VerifyPaymentParams {
  txHash: string;
  recipient: string;
  asset: Asset;
  minAmount: string;
}

/**
 * Confirms, directly against Horizon, that a submitted transaction actually
 * contains a successful payment to the expected recipient for at least the
 * expected asset/amount. Never trust a client-supplied txHash on its own —
 * anyone could POST an arbitrary hash (their own unrelated transaction, or a
 * fabricated string) to try to mark a payment link "completed" and trigger
 * its webhook without having paid.
 */
export async function verifyPaymentOnChain(params: VerifyPaymentParams): Promise<boolean> {
  const tx = await server
    .transactions()
    .transaction(params.txHash)
    .call()
    .catch(() => null);

  if (!tx || !tx.successful) return false;

  const operations = await server.operations().forTransaction(params.txHash).call();

  return operations.records.some((op: any) => {
    if (
      op.type !== 'payment' &&
      op.type !== 'path_payment_strict_receive' &&
      op.type !== 'path_payment_strict_send'
    ) {
      return false;
    }
    if (op.to !== params.recipient) return false;

    const opAssetCode = op.asset_type === 'native' ? 'XLM' : op.asset_code;
    const opAssetIssuer = op.asset_type === 'native' ? undefined : op.asset_issuer;

    if (opAssetCode !== params.asset.code) return false;
    if (params.asset.code !== 'XLM' && opAssetIssuer !== params.asset.issuer) return false;

    const receivedAmount = 'amount' in op ? op.amount : op.dest_amount;
    return parseFloat(receivedAmount) >= parseFloat(params.minAmount);
  });
}
