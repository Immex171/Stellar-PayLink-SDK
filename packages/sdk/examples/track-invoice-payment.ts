/**
 * Example: Create and inspect an invoice payment link.
 *
 * Run with:
 *   npx ts-node packages/sdk/examples/track-invoice-payment.ts
 */

import {
  createInvoice,
  formatPaymentAmount,
  isExpired,
  parsePayLink,
} from '../src';

const RECIPIENT = 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';

// 1. Create a structured invoice with an embedded payment request.
const { invoice, url } = createInvoice({
  title: 'Design Review Session',
  description: 'One-hour Stellar payment link design review.',
  recipient: RECIPIENT,
  customerName: 'Mina Okafor',
  customerEmail: 'mina@example.com',
  amount: '125.50',
  assetCode: 'XLM',
  dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
  metadata: {
    project: 'checkout-refresh',
    invoiceNumber: 'INV-1007',
  },
});

console.log('\n-- 1. Invoice created --------------------------------------');
console.log('Invoice ID:     ', invoice.id);
console.log('Title:          ', invoice.title);
console.log('Customer:       ', invoice.customerName);
console.log('Payment URL:    ', url);

// 2. Parse the generated payment link to recover the payment request.
const parsed = parsePayLink(url);

console.log('\n-- 2. Parsed payment link ----------------------------------');

if (!parsed.valid || !parsed.paymentRequest) {
  console.error('Parse failed:', parsed.errors);
  process.exitCode = 1;
} else {
  const request = parsed.paymentRequest;

  console.log('Payment ID:     ', request.id);
  console.log('Recipient:      ', request.recipient);
  console.log('Memo:           ', request.memo ?? '(none)');
  console.log('Invoice ID:     ', request.invoiceId ?? '(none)');

  // 3. Check whether the payment request has expired.
  console.log('\n-- 3. Expiry check -----------------------------------------');
  console.log('Expires at:     ', request.expiresAt?.toISOString() ?? '(no expiry)');
  console.log('Is expired:     ', isExpired(request.expiresAt));

  // 4. Format the amount for display in UI or receipts.
  console.log('\n-- 4. Display amount ---------------------------------------');
  console.log('Amount:         ', formatPaymentAmount(request.amount, request.asset));
}

console.log('\nDone.\n');
