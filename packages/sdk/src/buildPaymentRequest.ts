import { PaymentRequest, PayLinkOptions } from './types';
import { buildAsset, generateId } from './utils';

/**
 * Constructs a raw payment request from payment link options without generating a URL.
 *
 * @param options - Payment link fields to normalize into a payment request.
 * @returns Payment request object suitable for server-side storage or later URL generation.
 */
export function buildPaymentRequest(options: PayLinkOptions): PaymentRequest {
  const asset = options.asset ?? buildAsset('XLM');

  return {
    id: options.invoiceId ?? generateId(),
    recipient: options.recipient,
    amount: options.amount,
    asset,
    memo: options.memo,
    description: options.description,
    status: 'pending',
    createdAt: new Date(),
    expiresAt: options.expiresAt,
    successUrl: options.successUrl,
    cancelUrl: options.cancelUrl,
    metadata: options.metadata,
  };
}
