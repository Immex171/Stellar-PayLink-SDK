import { getPrisma, isDbConfigured } from './prisma';
import type { PaymentRequest, PaymentStatus } from '@stellar-paylink/sdk';

export { isDbConfigured };

export async function saveLink(request: PaymentRequest): Promise<void> {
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
  createdAt: Date;
  expiresAt: Date | null;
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
