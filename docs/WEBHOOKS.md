# Webhooks

Payment links and invoices can optionally notify a URL you control when
they're paid. This requires a database (`DATABASE_URL`) — webhook URLs and
delivery are stored per link/invoice, not embedded in the shareable URL
itself.

## Setup

1. Set `DATABASE_URL` (see [.env.example](../.env.example)) and run
   `npx prisma migrate dev --name init` from `apps/web`.
2. Set `WEBHOOK_SIGNING_SECRET` to a random string. Without it, webhooks are
   still delivered, but without a signature — only set this up without a
   secret for local testing.
3. When creating a link or invoice, expand "Advanced" and enter your
   webhook URL.

## Delivery

On a confirmed on-chain payment, `POST` is sent to your URL with:

```json
{
  "event": "payment_link.completed",
  "id": "abc123",
  "recipient": "GDQP2KPQ...",
  "amount": "50",
  "asset": { "code": "XLM" },
  "txHash": "3f2a...",
  "createdAt": "2026-01-01T12:00:00.000Z"
}
```

`event` is one of `payment_link.completed`, `invoice.completed`, or
`invoice.cancelled`.

Headers:

| Header                  | Description                                      |
|-------------------------|---------------------------------------------------|
| `X-PayLink-Timestamp`   | Unix ms timestamp the request was signed at        |
| `X-PayLink-Signature`   | HMAC-SHA256 hex digest, present only if `WEBHOOK_SIGNING_SECRET` is set |

Delivery is fire-and-forget with a 5s timeout and no retries — a failed
delivery never blocks or fails the payment confirmation itself. Redirects
are not followed.

## Verifying signatures

Use `verifyWebhookSignature` from `@stellar-paylink/sdk` in your receiving
server. Pass the **raw** request body string — not a re-serialized object,
since re-serialization can change key order/whitespace and break the match.

```typescript
import { verifyWebhookSignature, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_TIMESTAMP_HEADER } from '@stellar-paylink/sdk';

const rawBody = await req.text();
const signature = req.headers.get(WEBHOOK_SIGNATURE_HEADER);
const timestamp = req.headers.get(WEBHOOK_TIMESTAMP_HEADER);

const valid = await verifyWebhookSignature(rawBody, signature, process.env.WEBHOOK_SIGNING_SECRET, timestamp);
if (!valid) {
  return new Response('invalid signature', { status: 401 });
}
```

By default, a signature is only accepted within 5 minutes of its timestamp
(replay protection). Pass a 5th argument to widen or narrow that window.

## Trust model

The server verifies the submitted transaction hash against Horizon before
marking anything completed or firing a webhook — it never trusts the
payer's browser alone. Concretely: it confirms a successful payment
operation exists in that transaction, to the expected recipient, in the
expected asset, for at least the expected amount. This is what makes both
webhooks and single-use link deactivation trustworthy.

Webhook URLs are validated to reject `localhost`/loopback and RFC1918
private-IP hostnames as a basic SSRF guard. This does **not** resolve DNS,
so it won't catch a hostname that resolves to a private address at request
time (DNS rebinding) — don't treat it as a complete defense if you're
accepting webhook URLs from untrusted third parties.
