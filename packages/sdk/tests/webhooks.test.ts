import { signWebhookPayload, verifyWebhookSignature } from '../src/webhooks';

const SECRET = 'whsec_test_secret';
const PAYLOAD = JSON.stringify({ event: 'payment_link.completed', id: 'abc-123' });

describe('signWebhookPayload', () => {
  it('is deterministic for the same payload, secret, and timestamp', async () => {
    const sig1 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000000');
    const sig2 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000000');
    expect(sig1).toBe(sig2);
  });

  it('changes when the payload changes', async () => {
    const sig1 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000000');
    const sig2 = await signWebhookPayload(PAYLOAD + 'x', SECRET, '1700000000000');
    expect(sig1).not.toBe(sig2);
  });

  it('changes when the timestamp changes', async () => {
    const sig1 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000000');
    const sig2 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000001');
    expect(sig1).not.toBe(sig2);
  });

  it('changes when the secret changes', async () => {
    const sig1 = await signWebhookPayload(PAYLOAD, SECRET, '1700000000000');
    const sig2 = await signWebhookPayload(PAYLOAD, 'different_secret', '1700000000000');
    expect(sig1).not.toBe(sig2);
  });
});

describe('verifyWebhookSignature', () => {
  it('accepts a valid signature with a fresh timestamp', async () => {
    const timestamp = String(Date.now());
    const signature = await signWebhookPayload(PAYLOAD, SECRET, timestamp);
    expect(await verifyWebhookSignature(PAYLOAD, signature, SECRET, timestamp)).toBe(true);
  });

  it('rejects a signature computed with the wrong secret', async () => {
    const timestamp = String(Date.now());
    const signature = await signWebhookPayload(PAYLOAD, 'wrong_secret', timestamp);
    expect(await verifyWebhookSignature(PAYLOAD, signature, SECRET, timestamp)).toBe(false);
  });

  it('rejects a signature for a tampered payload', async () => {
    const timestamp = String(Date.now());
    const signature = await signWebhookPayload(PAYLOAD, SECRET, timestamp);
    expect(
      await verifyWebhookSignature(PAYLOAD + 'tampered', signature, SECRET, timestamp)
    ).toBe(false);
  });

  it('rejects a stale timestamp outside the tolerance window', async () => {
    const staleTimestamp = String(Date.now() - 10 * 60 * 1000); // 10 minutes old
    const signature = await signWebhookPayload(PAYLOAD, SECRET, staleTimestamp);
    expect(await verifyWebhookSignature(PAYLOAD, signature, SECRET, staleTimestamp)).toBe(
      false
    );
  });

  it('accepts a stale timestamp when tolerance is widened', async () => {
    const staleTimestamp = String(Date.now() - 10 * 60 * 1000);
    const signature = await signWebhookPayload(PAYLOAD, SECRET, staleTimestamp);
    expect(
      await verifyWebhookSignature(PAYLOAD, signature, SECRET, staleTimestamp, 3600)
    ).toBe(true);
  });

  it('rejects a missing signature or timestamp', async () => {
    const timestamp = String(Date.now());
    expect(await verifyWebhookSignature(PAYLOAD, '', SECRET, timestamp)).toBe(false);
    expect(await verifyWebhookSignature(PAYLOAD, 'abc', SECRET, '')).toBe(false);
  });

  it('rejects a non-numeric timestamp', async () => {
    const signature = await signWebhookPayload(PAYLOAD, SECRET, 'not-a-number');
    expect(await verifyWebhookSignature(PAYLOAD, signature, SECRET, 'not-a-number')).toBe(
      false
    );
  });

  it('rejects a signature of a different length without throwing', async () => {
    const timestamp = String(Date.now());
    await expect(
      verifyWebhookSignature(PAYLOAD, 'ab', SECRET, timestamp)
    ).resolves.toBe(false);
  });

  it('rejects a non-hex signature without throwing', async () => {
    const timestamp = String(Date.now());
    await expect(
      verifyWebhookSignature(PAYLOAD, 'not-hex-at-all!!', SECRET, timestamp)
    ).resolves.toBe(false);
  });
});
