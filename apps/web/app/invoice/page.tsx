'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, ExternalLink } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CopyButton } from '@/components/shared/CopyButton';
import { QRCodeDisplay } from '@/components/shared/QRCodeDisplay';
import { AssetSelector, type AssetSelection, ASSETS } from '@/components/shared/AssetSelector';
import {
  createInvoice,
  formatPaymentAmount,
  type Invoice,
} from '@stellar-paylink/sdk';

const BASE_URL =
  typeof window !== 'undefined' ? window.location.origin : 'https://stellarpaylink.app';

interface FormState {
  title: string;
  description: string;
  recipient: string;
  customerName: string;
  customerEmail: string;
  amount: string;
  asset: AssetSelection;
  memo: string;
  hasDueDate: boolean;
  dueDateStr: string;
  webhookUrl: string;
}

const INITIAL_FORM: FormState = {
  title: '',
  description: '',
  recipient: '',
  customerName: '',
  customerEmail: '',
  amount: '',
  asset: ASSETS[0],
  memo: '',
  hasDueDate: false,
  dueDateStr: '',
  webhookUrl: '',
};

interface GeneratedInvoice {
  invoice: Invoice;
  url: string;
}

export default function InvoicePage() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState<GeneratedInvoice | null>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    setGenerated(null);

    try {
      const dueDate =
        form.hasDueDate && form.dueDateStr
          ? new Date(form.dueDateStr)
          : undefined;

      const result = createInvoice(
        {
          title: form.title,
          description: form.description || undefined,
          recipient: form.recipient,
          customerName: form.customerName || undefined,
          customerEmail: form.customerEmail || undefined,
          amount: form.amount,
          assetCode: form.asset.code,
          assetIssuer: form.asset.issuer,
          memo: form.memo || undefined,
          dueDate,
        },
        BASE_URL
      );

      setGenerated(result);

      // Best-effort persistence — the invoice URL is already fully usable,
      // so a save failure (or no database configured) must not block it.
      fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...result.invoice,
          webhookUrl: form.webhookUrl || undefined,
        }),
      }).catch(() => {});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create invoice'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setGenerated(null);
    setForm(INITIAL_FORM);
    setError('');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-text-muted hover:text-text-primary text-sm transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
          <h1 className="font-heading font-bold text-3xl text-text-primary">
            Create Invoice
          </h1>
          <p className="text-text-secondary mt-2">
            Generate a professional invoice with a shareable payment link.
          </p>
        </div>

        {!generated ? (
          <form onSubmit={handleGenerate} className="space-y-5">
            {/* Invoice details section */}
            <div className="card space-y-4">
              <h2 className="font-heading font-semibold text-text-primary text-sm uppercase tracking-wider text-text-muted">
                Invoice Details
              </h2>

              <div>
                <label className="label">Invoice Title *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Website Redesign — Q2 2025"
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Describe the work, product, or service..."
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                />
              </div>
            </div>

            {/* Payment section */}
            <div className="card space-y-4">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-text-muted">
                Payment
              </h2>

              <div>
                <label className="label">Your Stellar Wallet Address *</label>
                <input
                  type="text"
                  className="input-field font-mono text-sm"
                  placeholder="GDQP2KPQG..."
                  value={form.recipient}
                  onChange={(e) => set('recipient', e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label">Amount *</label>
                <input
                  type="number"
                  step="0.0000001"
                  min="0.0000001"
                  className="input-field"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => set('amount', e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label">Asset</label>
                <AssetSelector
                  value={form.asset.code}
                  onChange={(asset) => set('asset', asset)}
                />
              </div>

              <div>
                <label className="label">
                  Memo{' '}
                  <span className="text-text-muted font-normal">(max 28 chars)</span>
                </label>
                <input
                  type="text"
                  className="input-field"
                  maxLength={28}
                  placeholder="Auto-generated from title if empty"
                  value={form.memo}
                  onChange={(e) => set('memo', e.target.value)}
                />
                <p
                  className={`text-xs mt-1 ${
                    form.memo.length > 24 ? 'text-status-warning' : 'text-text-muted'
                  }`}
                >
                  {form.memo.length}/28
                </p>
              </div>
            </div>

            {/* Customer section */}
            <div className="card space-y-4">
              <h2 className="font-heading font-semibold text-sm uppercase tracking-wider text-text-muted">
                Customer (optional)
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Customer Name</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Alice Chen"
                    value={form.customerName}
                    onChange={(e) => set('customerName', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Customer Email</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="alice@example.com"
                    value={form.customerEmail}
                    onChange={(e) => set('customerEmail', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Due date */}
            <div className="card !p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-text-secondary text-sm font-medium">
                  Set due date
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={form.hasDueDate}
                    onChange={(e) => set('hasDueDate', e.target.checked)}
                  />
                  <div className="w-9 h-5 bg-white/10 peer-focus:ring-2 peer-focus:ring-brand-primary/40 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-primary" />
                </label>
              </div>
              {form.hasDueDate && (
                <div>
                  <label className="label">Due Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.dueDateStr}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => set('dueDateStr', e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Advanced */}
            <details className="card !p-4">
              <summary className="text-text-secondary text-sm font-medium cursor-pointer select-none">
                Advanced (webhook)
              </summary>
              <div className="mt-4">
                <label className="label">
                  Webhook URL
                  <span className="text-text-muted font-normal ml-1">(optional)</span>
                </label>
                <input
                  type="url"
                  className="input-field text-sm"
                  placeholder="https://your-server.com/webhooks/stellar-paylink"
                  value={form.webhookUrl}
                  onChange={(e) => set('webhookUrl', e.target.value)}
                />
                <p className="text-text-muted text-xs mt-1">
                  Called when this invoice is confirmed paid on-chain. Signed with
                  WEBHOOK_SIGNING_SECRET — verify with verifyWebhookSignature() from
                  @stellar-paylink/sdk. Requires a database to be configured.
                </p>
              </div>
            </details>

            {error && (
              <div className="rounded-xl bg-status-danger/10 border border-status-danger/20 p-4 text-status-danger text-sm whitespace-pre-line">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 !py-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Invoice...
                </>
              ) : (
                'Generate Invoice'
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-5 animate-fade-in">
            {/* Success header */}
            <div className="card border-status-success/20 bg-status-success/5">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-8 h-8 rounded-full bg-status-success/20 flex items-center justify-center">
                  <span className="text-status-success text-sm">✓</span>
                </div>
                <h2 className="font-heading font-semibold text-text-primary">
                  Invoice created!
                </h2>
              </div>
              <p className="text-text-secondary text-sm ml-11">
                Invoice for{' '}
                <strong className="text-text-primary">
                  {formatPaymentAmount(
                    generated.invoice.amount,
                    generated.invoice.asset
                  )}
                </strong>{' '}
                is ready to share.
              </p>
            </div>

            {/* Invoice summary */}
            <div className="card space-y-3">
              <h3 className="font-heading font-semibold text-text-primary">
                {generated.invoice.title}
              </h3>
              {generated.invoice.description && (
                <p className="text-text-secondary text-sm">
                  {generated.invoice.description}
                </p>
              )}
              <div className="section-divider !my-3" />
              <DetailRow label="Invoice ID" value={generated.invoice.id} mono />
              <DetailRow
                label="Amount"
                value={formatPaymentAmount(
                  generated.invoice.amount,
                  generated.invoice.asset
                )}
              />
              {generated.invoice.customerName && (
                <DetailRow label="Customer" value={generated.invoice.customerName} />
              )}
              {generated.invoice.dueDate && (
                <DetailRow
                  label="Due Date"
                  value={generated.invoice.dueDate.toLocaleDateString()}
                />
              )}
            </div>

            {/* URL */}
            <div className="card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-text-secondary text-sm font-medium">
                  Payment Link
                </span>
                <CopyButton text={generated.url} />
              </div>
              <div className="bg-bg-secondary rounded-xl p-3 font-mono text-xs text-text-muted break-all">
                {generated.url}
              </div>
            </div>

            {/* QR Code */}
            <div className="card flex flex-col items-center py-8">
              <QRCodeDisplay
                value={generated.url}
                size={220}
                caption="Scan to pay this invoice"
                downloadable
                fileName={`invoice-${generated.invoice.id}`}
              />
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href={generated.url}
                className="btn-accent flex items-center justify-center gap-2 flex-1"
              >
                <ExternalLink className="w-4 h-4" />
                Preview Payment Page
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary flex-1"
              >
                Create Another
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-text-muted text-sm">{label}</span>
      <span
        className={`text-text-primary text-sm ${mono ? 'font-mono text-xs' : 'font-medium'}`}
      >
        {value}
      </span>
    </div>
  );
}
