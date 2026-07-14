import { NextRequest, NextResponse } from 'next/server';
import { isDbConfigured, getLinkById, markLinkStatus } from '@/lib/db/links';
import { getInvoiceById, updateInvoiceStatus } from '@/lib/db/invoices';
import { verifyPaymentOnChain } from '@/lib/stellar/verifyPayment';
import { deliverWebhook } from '@/lib/webhooks/deliver';
import { buildAsset, type WebhookPayload } from '@stellar-paylink/sdk';

/**
 * Called after the payer's wallet submits a transaction. Never trusts the
 * client's claim that the payment succeeded — re-verifies the txHash
 * against Horizon before marking anything completed or firing a webhook.
 * This is what makes single-use deactivation and webhooks trustworthy: a
 * payer (or anyone else) can't just POST an arbitrary hash to fake a paid
 * status.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const { txHash } = (await req.json()) as { txHash?: string };
  if (!txHash) {
    return NextResponse.json({ error: 'txHash is required' }, { status: 400 });
  }

  const link = await getLinkById(params.id);
  const invoice = link ? null : await getInvoiceById(params.id);
  const record = link ?? invoice;

  if (!record) {
    return NextResponse.json({ error: 'Payment link or invoice not found.' }, { status: 404 });
  }

  if (record.status === 'completed') {
    return NextResponse.json({ alreadyCompleted: true });
  }

  const verified = await verifyPaymentOnChain({
    txHash,
    recipient: record.recipient,
    asset: buildAsset(record.assetCode, record.assetIssuer ?? undefined),
    minAmount: record.amount,
  });

  if (!verified) {
    return NextResponse.json(
      { error: 'Transaction could not be verified as a matching completed payment.' },
      { status: 400 }
    );
  }

  if (link) {
    await markLinkStatus(params.id, 'completed', txHash);
  } else {
    await updateInvoiceStatus(params.id, 'completed', txHash);
  }

  if (record.webhookUrl) {
    const payload: WebhookPayload = {
      event: link ? 'payment_link.completed' : 'invoice.completed',
      id: params.id,
      recipient: record.recipient,
      amount: record.amount,
      asset: { code: record.assetCode, issuer: record.assetIssuer ?? undefined },
      txHash,
      createdAt: new Date().toISOString(),
    };
    // Fire-and-forget — a webhook delivery failure must never fail the
    // payment confirmation the payer is already looking at.
    deliverWebhook(record.webhookUrl, payload).catch(() => {});
  }

  return NextResponse.json({ verified: true, updated: true });
}
