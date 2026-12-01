import { ParsedPayLink, PaymentRequest } from './types';
import { buildAsset, generateId } from './utils';
import { validatePaymentRequest, validatePaymentUrl } from './validate';

/**
 * Parses a Stellar PayLink URL and returns a validated payment request.
 *
 * @param url - Payment link URL to parse.
 * @returns Parsed result with `valid`, `errors`, and a payment request when valid.
 */
export function parsePayLink(url: string): ParsedPayLink {
  const urlValidation = validatePaymentUrl(url);
  if (!urlValidation.valid) {
    return { valid: false, errors: urlValidation.errors };
  }

  try {
    const parsed = new URL(url);
    const p = parsed.searchParams;

    const assetCode = p.get('asset') ?? 'XLM';
    const issuer = p.get('issuer') ?? undefined;
    const asset = buildAsset(assetCode, issuer);

    const expiresRaw = p.get('expires');
    const expiresAt = expiresRaw ? new Date(expiresRaw) : undefined;

    const metaRaw = p.get('meta');
    let metadata: Record<string, string> | undefined;
    if (metaRaw) {
      try {
        metadata = JSON.parse(metaRaw);
      } catch {
        // malformed metadata is non-fatal; ignore it
      }
    }

    const paymentRequest: PaymentRequest = {
      id: p.get('id') ?? generateId(),
      recipient: p.get('recipient') ?? '',
      amount: p.get('amount') ?? '',
      asset,
      memo: p.get('memo') ?? undefined,
      description: p.get('desc') ?? undefined,
      status: 'pending',
      createdAt: new Date(),
      expiresAt,
      successUrl: p.get('success') ?? undefined,
      cancelUrl: p.get('cancel') ?? undefined,
      metadata,
    };

    const validation = validatePaymentRequest(paymentRequest);
    return {
      valid: validation.valid,
      errors: validation.errors,
      paymentRequest: validation.valid ? paymentRequest : undefined,
    };
  } catch (err) {
    return {
      valid: false,
      errors: [
        `Failed to parse payment link: ${err instanceof Error ? err.message : String(err)}`,
      ],
    };
  }
}
