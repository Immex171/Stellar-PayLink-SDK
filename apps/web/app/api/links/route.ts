import { NextRequest, NextResponse } from 'next/server';
import { validatePaymentRequest, type PaymentRequest } from '@stellar-paylink/sdk';
import { isDbConfigured, saveLink, listLinksByRecipient } from '@/lib/db/links';

// Note: this endpoint has no auth layer. Listing is scoped by Stellar
// public key (?recipient=G...), which is itself public information — same
// exposure as querying an account's payments directly on Horizon. It does
// not expose anything a block explorer wouldn't already show.

export async function GET(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false, links: [] });
  }

  const recipient = req.nextUrl.searchParams.get('recipient');
  if (!recipient) {
    return NextResponse.json({ error: 'recipient query param is required' }, { status: 400 });
  }

  const links = await listLinksByRecipient(recipient);
  return NextResponse.json({ configured: true, links });
}

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false });
  }

  const body = (await req.json()) as PaymentRequest;

  const validation = validatePaymentRequest({
    ...body,
    createdAt: new Date(body.createdAt),
    expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
  });

  if (!validation.valid) {
    return NextResponse.json({ error: validation.errors.join(' ') }, { status: 400 });
  }

  try {
    await saveLink({
      ...body,
      createdAt: new Date(body.createdAt),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save payment link.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ configured: true, saved: true });
}
