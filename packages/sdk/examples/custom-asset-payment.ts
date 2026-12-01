/**
 * Example: Create Stellar payment links for USDC and custom assets.
 *
 * Run with:
 *   npx ts-node packages/sdk/examples/custom-asset-payment.ts
 */

import {
  USDC_ISSUER_TESTNET,
  buildAsset,
  createPayLink,
  parsePayLink,
  validatePaymentRequest,
} from '../src';

const RECIPIENT = 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';
const CUSTOM_ASSET_CODE = 'COFFEE';
const CUSTOM_ASSET_ISSUER = 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';

function printParsedAsset(url: string): void {
  const parsed = parsePayLink(url);

  if (!parsed.valid || !parsed.paymentRequest) {
    console.error('Could not parse generated link:', parsed.errors);
    return;
  }

  const { asset } = parsed.paymentRequest;
  console.log('Parsed asset code:  ', asset.code);
  console.log('Parsed asset type:  ', asset.type);
  console.log('Parsed issuer:      ', asset.issuer ?? '(native asset)');
}

console.log('\n-- 1. Testnet USDC payment link ----------------------------');

const testnetUsdc = buildAsset('USDC', USDC_ISSUER_TESTNET);
const { paymentRequest: usdcRequest, url: usdcUrl } = createPayLink({
  recipient: RECIPIENT,
  amount: '25.50',
  asset: testnetUsdc,
  memo: 'invoice-1001',
  description: 'USDC testnet invoice',
});

console.log('USDC issuer:        ', testnetUsdc.issuer);
console.log('USDC link valid:    ', validatePaymentRequest(usdcRequest).valid);
console.log('USDC payment link:  ', usdcUrl);
printParsedAsset(usdcUrl);

console.log('\n-- 2. Fully custom asset payment link ----------------------');

const customAsset = buildAsset(CUSTOM_ASSET_CODE, CUSTOM_ASSET_ISSUER);
const { paymentRequest: customRequest, url: customUrl } = createPayLink({
  recipient: RECIPIENT,
  amount: '10',
  asset: customAsset,
  memo: 'custom-asset-demo',
  description: 'Payment link for a custom Stellar asset',
});

console.log('Custom asset code:  ', customAsset.code);
console.log('Custom issuer:      ', customAsset.issuer);
console.log('Custom link valid:  ', validatePaymentRequest(customRequest).valid);
console.log('Custom payment link:', customUrl);
printParsedAsset(customUrl);

console.log('\nIssuer note: non-native Stellar assets require an issuer G-address.');
console.log('Native XLM is the exception and should be built with buildAsset("XLM").\n');
