import { MAX_AMOUNT, MIN_AMOUNT, STELLAR_ADDRESS_REGEX } from './constants';
import { Asset } from './types';

/**
 * Generates a short, URL-safe identifier for invoices and payment requests.
 *
 * @returns A timestamp-prefixed unique identifier string.
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 9);
  return `${timestamp}-${random}`;
}

/**
 * Checks whether a string matches the expected Stellar public G-address format.
 *
 * @param address - Candidate Stellar wallet address.
 * @returns `true` when the address matches the SDK address pattern.
 */
export function isValidStellarAddress(address: string): boolean {
  return STELLAR_ADDRESS_REGEX.test(address);
}

/**
 * Checks whether an amount string is positive and within Stellar precision limits.
 *
 * @param amount - Decimal amount as a string.
 * @returns `true` when the amount is within the supported range and precision.
 */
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

/**
 * Checks whether a memo is a string and fits within a maximum length.
 *
 * @param memo - Memo text to check.
 * @param maxLength - Maximum allowed number of characters.
 * @returns `true` when the memo is valid for the provided limit.
 */
export function isValidMemo(memo: string, maxLength: number): boolean {
  return typeof memo === 'string' && memo.length <= maxLength;
}

/**
 * Checks whether an optional expiry date has already passed.
 *
 * @param expiresAt - Optional payment expiration date.
 * @returns `true` when an expiry date exists and is in the past.
 */
export function isExpired(expiresAt?: Date): boolean {
  if (!expiresAt) return false;
  return new Date() > expiresAt;
}

/**
 * Formats a payment amount with locale separators and the asset code.
 *
 * @param amount - Decimal amount as a string.
 * @param asset - Asset whose code should be displayed next to the amount.
 * @returns A user-facing amount string such as `1,000.00 XLM`.
 */
export function formatPaymentAmount(amount: string, asset: Asset): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return `0 ${asset.code}`;
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 7,
  });
  return `${formatted} ${asset.code}`;
}

/**
 * Encodes an object as URL-safe base64 JSON.
 *
 * @param obj - JSON-serializable object to encode.
 * @returns URL-safe base64 representation without padding.
 */
export function encodeBase64Url(obj: Record<string, unknown>): string {
  const json = JSON.stringify(obj);
  const base64 = Buffer.from(json, 'utf-8').toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Decodes URL-safe base64 JSON into an object.
 *
 * @param encoded - URL-safe base64 string created from JSON.
 * @returns Decoded object.
 * @throws If the input is not valid base64 JSON.
 */
export function decodeBase64Url(encoded: string): Record<string, unknown> {
  const padded =
    encoded + '=='.slice(0, (4 - (encoded.length % 4)) % 4);
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(base64, 'base64').toString('utf-8');
  return JSON.parse(json);
}

/**
 * Builds an SDK asset descriptor for native XLM, USDC, or a custom asset.
 *
 * @param code - Asset code such as `XLM`, `USDC`, or a custom token code.
 * @param issuer - Optional issuer account, required when validating non-XLM assets.
 * @returns Normalized asset descriptor used by payment requests.
 */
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
