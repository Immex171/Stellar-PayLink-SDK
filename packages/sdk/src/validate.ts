import { MAX_MEMO_LENGTH } from './constants';
import { Asset, PaymentRequest, ValidationResult } from './types';
import {
  isExpired,
  isValidAmount,
  isValidMemo,
  isValidStellarAddress,
} from './utils';

/**
 * Validates that a recipient is a Stellar public account address.
 *
 * @param recipient - Candidate Stellar wallet address, expected to be a 56-character G-address.
 * @returns A validation result containing any recipient-specific errors.
 */
export function validateRecipient(recipient: string): ValidationResult {
  const errors: string[] = [];
  if (!recipient || recipient.trim() === '') {
    errors.push('Recipient wallet address is required.');
  } else if (!isValidStellarAddress(recipient)) {
    errors.push(
      'Invalid Stellar wallet address. Address must start with G and be 56 characters.'
    );
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a Stellar payment amount string.
 *
 * @param amount - Decimal amount as a string, supporting up to 7 fractional digits.
 * @returns A validation result containing any amount-specific errors.
 */
export function validateAmount(amount: string): ValidationResult {
  const errors: string[] = [];
  if (!amount || amount.trim() === '') {
    errors.push('Amount is required.');
  } else if (!isValidAmount(amount)) {
    errors.push(
      'Invalid amount. Must be a positive number with up to 7 decimal places.'
    );
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates that an asset has the required code and issuer fields.
 *
 * @param asset - Asset descriptor to validate.
 * @returns A validation result containing any asset-specific errors.
 */
export function validateAsset(asset: Asset): ValidationResult {
  const errors: string[] = [];
  if (!asset || !asset.code) {
    errors.push('Asset is required.');
  } else if (asset.type !== 'XLM' && !asset.issuer) {
    errors.push(`Asset issuer is required for ${asset.code}.`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates an optional Stellar memo against the SDK memo length limit.
 *
 * @param memo - Optional memo text to include with the payment.
 * @returns A validation result containing any memo-specific errors.
 */
export function validateMemo(memo?: string): ValidationResult {
  const errors: string[] = [];
  if (memo !== undefined && !isValidMemo(memo, MAX_MEMO_LENGTH)) {
    errors.push(
      `Memo must be ${MAX_MEMO_LENGTH} characters or fewer. Received ${memo.length}.`
    );
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates that an optional payment expiry is not in the past.
 *
 * @param expiresAt - Optional expiration date for the payment link.
 * @returns A validation result containing any expiry-specific errors.
 */
export function validateExpiry(expiresAt?: Date): ValidationResult {
  const errors: string[] = [];
  if (expiresAt && isExpired(expiresAt)) {
    errors.push('Payment link has expired.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates the shape and required query parameters of a payment link URL.
 *
 * @param url - Payment link URL to validate.
 * @returns A validation result containing URL parsing or missing-parameter errors.
 */
export function validatePaymentUrl(url: string): ValidationResult {
  const errors: string[] = [];
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has('recipient')) {
      errors.push('Payment URL is missing required "recipient" parameter.');
    }
    if (!parsed.searchParams.has('amount')) {
      errors.push('Payment URL is missing required "amount" parameter.');
    }
  } catch {
    errors.push('Invalid payment URL format.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Runs all SDK validation checks for a complete payment request.
 *
 * @param request - Payment request object to validate.
 * @returns A validation result containing the combined validation errors.
 */
export function validatePaymentRequest(
  request: PaymentRequest
): ValidationResult {
  const allErrors: string[] = [];

  const recipientResult = validateRecipient(request.recipient);
  const amountResult = validateAmount(request.amount);
  const assetResult = validateAsset(request.asset);
  const memoResult = validateMemo(request.memo);
  const expiryResult = validateExpiry(request.expiresAt);

  allErrors.push(
    ...recipientResult.errors,
    ...amountResult.errors,
    ...assetResult.errors,
    ...memoResult.errors,
    ...expiryResult.errors
  );

  return { valid: allErrors.length === 0, errors: allErrors };
}
