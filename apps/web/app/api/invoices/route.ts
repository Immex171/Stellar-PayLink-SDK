import { NextRequest, NextResponse } from 'next/server';
import { validatePaymentRequest, type Invoice } from '@stellar-paylink/sdk';
import { isDbConfigured, saveInvoice, listInvoicesByRecipient } from '@/lib/db/invoices';
import { isWebhookUrlAllowed } from '@/lib/webhooks/deliver';

export async function GET(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false, invoices: [] });
  }

  const recipient = req.nextUrl.searchParams.get('recipient');
  if (!recipient) {
    return NextResponse.json({ error: 'recipient query param is required' }, { status: 400 });
  }

  const invoices = await listInvoicesByRecipient(recipient);
  return NextResponse.json({ configured: true, invoices });
}

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const body = (await req.json()) as Invoice & { webhookUrl?: string };

  const validation = validatePaymentRequest({
    ...body.paymentRequest,
    createdAt: new Date(body.paymentRequest.createdAt),
    expiresAt: body.paymentRequest.expiresAt
      ? new Date(body.paymentRequest.expiresAt)
      : undefined,
  });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.errors.join(' ') }, { status: 400 });
  }

  if (body.webhookUrl && !isWebhookUrlAllowed(body.webhookUrl)) {
    return NextResponse.json(
      { error: 'webhookUrl must be a valid http(s) URL that is not a loopback/private address.' },
      { status: 400 }
    );
  }

  try {
    await saveInvoice(
      {
        ...body,
        createdAt: new Date(body.createdAt),
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
        paidAt: body.paidAt ? new Date(body.paidAt) : undefined,
      },
      { webhookUrl: body.webhookUrl }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save invoice.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ configured: true, saved: true });
}
