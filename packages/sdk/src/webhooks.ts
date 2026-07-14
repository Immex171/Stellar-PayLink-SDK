export type WebhookEventType =
  | 'payment_link.completed'
  | 'payment_link.failed'
  | 'invoice.completed'
  | 'invoice.cancelled';

export interface WebhookPayload {
  event: WebhookEventType;
  id: string;
  recipient: string;
  amount: string;
  asset: { code: string; issuer?: string };
  txHash?: string;
  createdAt: string;
}

export const WEBHOOK_SIGNATURE_HEADER = 'x-paylink-signature';
export const WEBHOOK_TIMESTAMP_HEADER = 'x-paylink-timestamp';
const DEFAULT_TOLERANCE_SECONDS = 300;

// Uses the Web Crypto API (globalThis.crypto.subtle) rather than Node's
// `crypto` module. Both browsers and modern Node (18.19+/20+) provide it
// natively, so importing it needs no module resolution at all — unlike
// `require('crypto')`, which bundlers substitute with a large crypto-browserify
// polyfill for any client bundle that transitively imports this file, even
// callers that never use these functions.

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Computes the HMAC-SHA256 signature for a webhook delivery. The signed
 * message is `${timestamp}.${payload}` so a captured signature can't be
 * replayed against a different timestamp or body.
 */
export async function signWebhookPayload(
  payload: string,
  secret: string,
  timestamp: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${timestamp}.${payload}`)
  );
  return toHex(signature);
}

/**
 * Verifies a webhook delivery's signature and freshness. Receivers should
 * call this with the exact raw request body string (not a re-serialized
 * object, since re-serialization can change key order/whitespace and break
 * the signature match).
 */
export async function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string,
  timestamp: string,
  toleranceSeconds: number = DEFAULT_TOLERANCE_SECONDS
): Promise<boolean> {
  if (!signature || !timestamp) return false;
  if (!/^[0-9a-f]+$/i.test(signature)) return false;

  const timestampMs = Number(timestamp);
  if (!Number.isFinite(timestampMs)) return false;

  const ageSeconds = Math.abs(Date.now() - timestampMs) / 1000;
  if (ageSeconds > toleranceSeconds) return false;

  const expected = await signWebhookPayload(payload, secret, timestamp);
  return timingSafeEqualHex(expected, signature);
}
