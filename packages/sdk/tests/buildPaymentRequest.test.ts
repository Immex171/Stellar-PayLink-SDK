import { buildPaymentRequest } from '../src/buildPaymentRequest';
import { buildAsset } from '../src/utils';
import { USDC_ISSUER_TESTNET } from '../src/constants';

const VALID_RECIPIENT =
  'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';

describe('buildPaymentRequest', () => {
  it('defaults to XLM when no asset is given', () => {
    const request = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '25',
    });

    expect(request.asset).toEqual({ type: 'XLM', code: 'XLM' });
    expect(request.status).toBe('pending');
    expect(request.recipient).toBe(VALID_RECIPIENT);
    expect(request.amount).toBe('25');
    expect(request.createdAt).toBeInstanceOf(Date);
  });

  it('uses a provided asset', () => {
    const request = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '100',
      asset: buildAsset('USDC', USDC_ISSUER_TESTNET),
    });

    expect(request.asset.code).toBe('USDC');
    expect(request.asset.issuer).toBe(USDC_ISSUER_TESTNET);
  });

  it('uses invoiceId as the request id when provided, otherwise generates one', () => {
    const withInvoiceId = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '10',
      invoiceId: 'invoice-42',
    });
    expect(withInvoiceId.id).toBe('invoice-42');

    const withoutInvoiceId = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '10',
    });
    expect(withoutInvoiceId.id).toBeTruthy();
    expect(withoutInvoiceId.id).not.toBe('invoice-42');
  });

  it('carries through optional fields unchanged', () => {
    const expiresAt = new Date(Date.now() + 60_000);
    const request = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '10',
      memo: 'order-1',
      description: 'Order #1',
      expiresAt,
      successUrl: 'https://example.com/success',
      cancelUrl: 'https://example.com/cancel',
      metadata: { orderId: '1' },
    });

    expect(request.memo).toBe('order-1');
    expect(request.description).toBe('Order #1');
    expect(request.expiresAt).toBe(expiresAt);
    expect(request.successUrl).toBe('https://example.com/success');
    expect(request.cancelUrl).toBe('https://example.com/cancel');
    expect(request.metadata).toEqual({ orderId: '1' });
  });

  it('does not generate a URL — it only builds the request object', () => {
    const request = buildPaymentRequest({
      recipient: VALID_RECIPIENT,
      amount: '10',
    });
    expect(request).not.toHaveProperty('url');
  });
});
