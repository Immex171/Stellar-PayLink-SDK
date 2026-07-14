import { NextRequest, NextResponse } from 'next/server';
import { getLinkById } from '@/lib/db/links';
import { getInvoiceById } from '@/lib/db/invoices';

/**
 * Status lookup used by the checkout page to detect a deactivated
 * (single-use, already paid) or cancelled link/invoice before letting the
 * payer attempt to pay. Returns found:false when no database is configured
 * — the checkout page falls back to its URL-only behavior in that case.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const link = await getLinkById(params.id);
  if (link) {
    return NextResponse.json({
      found: true,
      type: 'link',
      status: link.status,
      singleUse: link.singleUse,
    });
  }

  const invoice = await getInvoiceById(params.id);
  if (invoice) {
    return NextResponse.json({
      found: true,
      type: 'invoice',
      status: invoice.status,
      singleUse: false,
    });
  }

  return NextResponse.json({ found: false });
}
