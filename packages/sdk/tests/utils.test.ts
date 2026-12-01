import {
  isValidStellarAddress,
  isValidAmount,
  isValidMemo,
  isExpired,
  formatPaymentAmount,
  buildAsset,
  generateId,
  getPayLinkExpiryCountdown,
} from '../src/utils';
import { USDC_ISSUER_TESTNET } from '../src/constants';

const VALID_RECIPIENT =
  'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';

describe('isValidStellarAddress', () => {
  it('accepts a valid G-address', () => {
    expect(isValidStellarAddress(VALID_RECIPIENT)).toBe(true);
  });

  it('rejects an address not starting with G', () => {
    expect(isValidStellarAddress('S' + VALID_RECIPIENT.slice(1))).toBe(false);
  });

  it('rejects a too-short address', () => {
    expect(isValidStellarAddress('GABC')).toBe(false);
  });

  it('rejects an empty string', () => {
    expect(isValidStellarAddress('')).toBe(false);
  });
});

describe('isValidAmount', () => {
  it('accepts whole numbers', () => {
    expect(isValidAmount('100')).toBe(true);
  });

  it('accepts 7 decimal places', () => {
    expect(isValidAmount('1.1234567')).toBe(true);
  });

  it('rejects 8 decimal places', () => {
    expect(isValidAmount('1.12345678')).toBe(false);
  });

  it('rejects zero', () => {
    expect(isValidAmount('0')).toBe(false);
  });

  it('rejects negative numbers', () => {
    expect(isValidAmount('-10')).toBe(false);
  });

  it('rejects non-numeric', () => {
    expect(isValidAmount('abc')).toBe(false);
  });
});

describe('isValidMemo', () => {
  it('accepts short memo', () => {
    expect(isValidMemo('hello', 28)).toBe(true);
  });

  it('accepts memo at exactly max length', () => {
    expect(isValidMemo('a'.repeat(28), 28)).toBe(true);
  });

  it('rejects memo exceeding max length', () => {
    expect(isValidMemo('a'.repeat(29), 28)).toBe(false);
  });
});

describe('isExpired', () => {
  it('returns false for a future date', () => {
    expect(isExpired(new Date(Date.now() + 10000))).toBe(false);
  });

  it('returns true for a past date', () => {
    expect(isExpired(new Date(Date.now() - 1000))).toBe(true);
  });

  it('returns false when no date provided', () => {
    expect(isExpired(undefined)).toBe(false);
  });
});

describe('getPayLinkExpiryCountdown', () => {
  const now = new Date('2026-06-13T00:00:00.000Z');

  it('returns days remaining for links more than a day away', () => {
    expect(
      getPayLinkExpiryCountdown(new Date('2026-06-15T12:00:00.000Z'), now)
    ).toBe('2 days remaining');
  });

  it('returns hours remaining for links under a day away', () => {
    expect(
      getPayLinkExpiryCountdown(new Date('2026-06-13T05:30:00.000Z'), now)
    ).toBe('5 hours remaining');
  });

  it('returns minutes remaining for links under an hour away', () => {
    expect(
      getPayLinkExpiryCountdown(new Date('2026-06-13T00:59:00.000Z'), now)
    ).toBe('59 minutes remaining');
  });

  it('returns Expired for past dates', () => {
    expect(
      getPayLinkExpiryCountdown(new Date('2026-06-12T23:59:00.000Z'), now)
    ).toBe('Expired');
  });
});

describe('formatPaymentAmount', () => {
  it('formats XLM amount', () => {
    const result = formatPaymentAmount('42.5', buildAsset('XLM'));
    expect(result).toContain('42.5');
    expect(result).toContain('XLM');
  });

  it('formats USDC amount', () => {
    const result = formatPaymentAmount('1000', buildAsset('USDC', USDC_ISSUER_TESTNET));
    expect(result).toContain('USDC');
  });

  it('handles invalid amount gracefully', () => {
    const result = formatPaymentAmount('not-a-number', buildAsset('XLM'));
    expect(result).toContain('0');
  });
});

describe('buildAsset', () => {
  it('builds XLM asset', () => {
    const asset = buildAsset('XLM');
    expect(asset.type).toBe('XLM');
    expect(asset.code).toBe('XLM');
    expect(asset.issuer).toBeUndefined();
  });

  it('builds USDC asset with issuer', () => {
    const asset = buildAsset('USDC', USDC_ISSUER_TESTNET);
    expect(asset.type).toBe('USDC');
    expect(asset.issuer).toBe(USDC_ISSUER_TESTNET);
  });

  it('builds custom asset', () => {
    const asset = buildAsset('TOKEN', 'GABCISSUER123');
    expect(asset.type).toBe('custom');
    expect(asset.code).toBe('TOKEN');
  });
});

describe('generateId', () => {
  it('generates a non-empty string', () => {
    expect(generateId()).toBeTruthy();
  });

  it('generates unique IDs', () => {
    const ids = new Set(Array.from({ length: 100 }, generateId));
    expect(ids.size).toBe(100);
  });

  it('contains a dash separator', () => {
    expect(generateId()).toContain('-');
  });
});
