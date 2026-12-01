import { MAX_AMOUNT, MIN_AMOUNT, STELLAR_ADDRESS_REGEX } from './constants';
import { Asset } from './types';

export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 9);
  return `${timestamp}-${random}`;
}

export function isValidStellarAddress(address: string): boolean {
  return STELLAR_ADDRESS_REGEX.test(address);
}

export function isValidAmount(amount: string): boolean {
  const num = parseFloat(amount);
  if (isNaN(num) || num <= 0) return false;
  const min = parseFloat(MIN_AMOUNT);
  const max = parseFloat(MAX_AMOUNT);
  if (num < min || num > max) return false;
  // Stellar supports up to 7 decimal places
  const decimalMatch = amount.match(/\.(\d+)$/);
  if (decimalMatch && decimalMatch[1].length > 7) return false;
  return true;
}

export function isValidMemo(memo: string, maxLength: number): boolean {
  return typeof memo === 'string' && memo.length <= maxLength;
}

export function isExpired(expiresAt?: Date): boolean {
  if (!expiresAt) return false;
  return new Date() > expiresAt;
}

export function getPayLinkExpiryCountdown(
  expiresAt: Date,
  now: Date = new Date()
): string {
  const remainingMs = expiresAt.getTime() - now.getTime();

  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return 'Expired';
  }

  const remainingMinutes = Math.ceil(remainingMs / 60000);
  const days = Math.floor(remainingMinutes / 1440);
  if (days >= 1) {
    return `${days} ${days === 1 ? 'day' : 'days'} remaining`;
  }

  const hours = Math.floor(remainingMinutes / 60);
  if (hours >= 1) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} remaining`;
  }

  return `${remainingMinutes} ${
    remainingMinutes === 1 ? 'minute' : 'minutes'
  } remaining`;
}

export function formatPaymentAmount(amount: string, asset: Asset): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return `0 ${asset.code}`;
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 7,
  });
  return `${formatted} ${asset.code}`;
}

export function encodeBase64Url(obj: Record<string, unknown>): string {
  const json = JSON.stringify(obj);
  const base64 = Buffer.from(json, 'utf-8').toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

export function decodeBase64Url(encoded: string): Record<string, unknown> {
  const padded =
    encoded + '=='.slice(0, (4 - (encoded.length % 4)) % 4);
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(base64, 'base64').toString('utf-8');
  return JSON.parse(json);
}

export function buildAsset(
  code: string,
  issuer?: string
): Asset {
  if (code === 'XLM') {
    return { type: 'XLM', code: 'XLM' };
  }
  if (code === 'USDC') {
    return { type: 'USDC', code: 'USDC', issuer };
  }
  return { type: 'custom', code, issuer };
}
