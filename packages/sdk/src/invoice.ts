import { Invoice, PayLinkOptions } from './types';
import { buildAsset, generateId } from './utils';
import { createPayLink } from './createPayLink';

export interface CreateInvoiceOptions {
  title: string;
  description?: string;
  recipient: string;
  customerName?: string;
  customerEmail?: string;
  amount: string;
  assetCode?: string;
  assetIssuer?: string;
  memo?: string;
  dueDate?: Date;
  metadata?: Record<string, string>;
}

export interface CreateInvoiceResult {
  invoice: Invoice;
  url: string;
}

/**
 * Creates a structured invoice with an embedded payment request and shareable URL.
 *
 * @param options - Invoice, customer, asset, amount, due-date, and metadata fields.
 * @param baseUrl - Base application URL used when generating the invoice payment link.
 * @returns The invoice object and its shareable payment URL.
 * @throws If the embedded payment link fields fail validation.
 */
export function createInvoice(
  options: CreateInvoiceOptions,
  baseUrl: string = 'https://stellarpaylink.app'
): CreateInvoiceResult {
  const invoiceId = generateId();
  const asset = buildAsset(
    options.assetCode ?? 'XLM',
    options.assetIssuer
  );

  const payLinkOptions: PayLinkOptions = {
    recipient: options.recipient,
    amount: options.amount,
    asset,
    memo: options.memo ?? options.title.slice(0, 28),
    description: options.description,
    invoiceId,
    expiresAt: options.dueDate,
    metadata: {
      ...(options.customerName ? { customerName: options.customerName } : {}),
      ...(options.customerEmail
        ? { customerEmail: options.customerEmail }
        : {}),
      invoiceTitle: options.title,
      ...(options.metadata ?? {}),
    },
  };

  const { paymentRequest, url } = createPayLink(payLinkOptions, baseUrl);

  const invoice: Invoice = {
    id: invoiceId,
    title: options.title,
    description: options.description,
    recipient: options.recipient,
    customerName: options.customerName,
    customerEmail: options.customerEmail,
    amount: options.amount,
    asset,
    memo: paymentRequest.memo,
    status: 'pending',
    createdAt: new Date(),
    dueDate: options.dueDate,
    paymentRequest,
    metadata: options.metadata,
  };

  return { invoice, url };
}
