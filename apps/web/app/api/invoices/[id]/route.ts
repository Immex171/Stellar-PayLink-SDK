import { NextRequest, NextResponse } from 'next/server';
import type { PaymentStatus } from '@stellar-paylink/sdk';
import { isDbConfigured, updateInvoiceStatus } from '@/lib/db/invoices';

const MANUALLY_SETTABLE: PaymentStatus[] = ['completed', 'cancelled'];

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const body = (await req.json()) as { status?: PaymentStatus; txHash?: string };

  if (!body.status || !MANUALLY_SETTABLE.includes(body.status)) {
    return NextResponse.json(
      { error: `status must be one of: ${MANUALLY_SETTABLE.join(', ')}` },
      { status: 400 }
    );
  }

  try {
    await updateInvoiceStatus(params.id, body.status, body.txHash);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update invoice.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ updated: true });
}
