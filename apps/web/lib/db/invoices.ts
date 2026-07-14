import { getPrisma, isDbConfigured } from './prisma';
import type { Invoice, PaymentStatus } from '@stellar-paylink/sdk';

export { isDbConfigured };

export interface SaveInvoiceOptions {
  webhookUrl?: string;
}

export async function saveInvoice(
  invoice: Invoice,
  options: SaveInvoiceOptions = {}
): Promise<void> {
  if (!isDbConfigured()) return;

  await getPrisma().invoice.create({
    data: {
      id: invoice.id,
      title: invoice.title,
      description: invoice.description,
      recipient: invoice.recipient,
      customerName: invoice.customerName,
      customerEmail: invoice.customerEmail,
      amount: invoice.amount,
      assetCode: invoice.asset.code,
      assetIssuer: invoice.asset.issuer,
      memo: invoice.memo,
      metadata: invoice.metadata,
      dueDate: invoice.dueDate,
      webhookUrl: options.webhookUrl,
    },
  });
}

export interface SavedInvoice {
  id: string;
  title: string;
  description: string | null;
  recipient: string;
  customerName: string | null;
  customerEmail: string | null;
  amount: string;
  assetCode: string;
  assetIssuer: string | null;
  memo: string | null;
  status: PaymentStatus;
  txHash: string | null;
  webhookUrl: string | null;
  createdAt: Date;
  dueDate: Date | null;
  paidAt: Date | null;
}

export async function listInvoicesByRecipient(recipient: string): Promise<SavedInvoice[]> {
  if (!isDbConfigured()) return [];

  return getPrisma().invoice.findMany({
    where: { recipient },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getInvoiceById(id: string): Promise<SavedInvoice | null> {
  if (!isDbConfigured()) return null;
  return getPrisma().invoice.findUnique({ where: { id } });
}

const VALID_MANUAL_STATUSES: PaymentStatus[] = ['completed', 'cancelled'];

export async function updateInvoiceStatus(
  id: string,
  status: PaymentStatus,
  txHash?: string
): Promise<void> {
  if (!isDbConfigured()) return;
  if (!VALID_MANUAL_STATUSES.includes(status)) {
    throw new Error(`Cannot manually set invoice status to "${status}".`);
  }

  await getPrisma().invoice.update({
    where: { id },
    data: {
      status,
      txHash,
      paidAt: status === 'completed' ? new Date() : undefined,
    },
  });
}
