import {
  signWebhookPayload,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  type WebhookPayload,
} from '@stellar-paylink/sdk';

const BLOCKED_HOSTNAMES = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
const PRIVATE_IP_PATTERNS = [
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
];

/**
 * Best-effort SSRF guard for user-supplied webhook URLs: rejects obvious
 * loopback/private-network targets by hostname. This does NOT resolve DNS,
 * so a hostname that resolves to a private IP at request time (DNS
 * rebinding) isn't caught here — treat this as a basic filter, not a
 * complete defense.
 */
export function isWebhookUrlAllowed(rawUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;

  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.includes(hostname)) return false;
  if (PRIVATE_IP_PATTERNS.some((pattern) => pattern.test(hostname))) return false;

  return true;
}

/**
 * Delivers a webhook, signed with WEBHOOK_SIGNING_SECRET if set. Fire-and-forget
 * by design — a failed delivery must never block or fail the on-chain payment
 * confirmation flow that triggers it. Redirects are not followed, since a
 * malicious target could otherwise redirect to a blocked internal address
 * after passing the URL check above.
 */
export async function deliverWebhook(webhookUrl: string, payload: WebhookPayload): Promise<void> {
  if (!isWebhookUrlAllowed(webhookUrl)) return;

  const secret = process.env.WEBHOOK_SIGNING_SECRET;
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    [WEBHOOK_TIMESTAMP_HEADER]: timestamp,
  };
  if (secret) {
    headers[WEBHOOK_SIGNATURE_HEADER] = await signWebhookPayload(body, secret, timestamp);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body,
      redirect: 'manual',
      signal: controller.signal,
    });
  } catch {
    // Best-effort: delivery failures never propagate to the caller.
  } finally {
    clearTimeout(timeoutId);
  }
}
