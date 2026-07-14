import { getPrisma, isDbConfigured } from './prisma';
import type { PaymentRequest, PaymentStatus } from '@stellar-paylink/sdk';

export { isDbConfigured };

export interface SaveLinkOptions {
  webhookUrl?: string;
  singleUse?: boolean;
}

export async function saveLink(
  request: PaymentRequest,
  options: SaveLinkOptions = {}
): Promise<void> {
  if (!isDbConfigured()) return;

  await getPrisma().paymentLink.create({
    data: {
      id: request.id,
      recipient: request.recipient,
      amount: request.amount,
      assetCode: request.asset.code,
      assetIssuer: request.asset.issuer,
      memo: request.memo,
      description: request.description,
      successUrl: request.successUrl,
      cancelUrl: request.cancelUrl,
      metadata: request.metadata,
      expiresAt: request.expiresAt,
      webhookUrl: options.webhookUrl,
      singleUse: options.singleUse ?? false,
    },
  });
}

export interface SavedLink {
  id: string;
  recipient: string;
  amount: string;
  assetCode: string;
  assetIssuer: string | null;
  memo: string | null;
  description: string | null;
  status: PaymentStatus;
  txHash: string | null;
  webhookUrl: string | null;
  singleUse: boolean;
  createdAt: Date;
  expiresAt: Date | null;
}

export async function getLinkById(id: string): Promise<SavedLink | null> {
  if (!isDbConfigured()) return null;
  return getPrisma().paymentLink.findUnique({ where: { id } });
}

export async function listLinksByRecipient(recipient: string): Promise<SavedLink[]> {
  if (!isDbConfigured()) return [];

  return getPrisma().paymentLink.findMany({
    where: { recipient },
    orderBy: { createdAt: 'desc' },
  });
}

export async function markLinkStatus(
  id: string,
  status: PaymentStatus,
  txHash?: string
): Promise<void> {
  if (!isDbConfigured()) return;

  await getPrisma().paymentLink.update({
    where: { id },
    data: { status, txHash },
  });
}
