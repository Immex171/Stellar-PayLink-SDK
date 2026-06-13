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
  createPayLink,
  buildAsset,
  formatPaymentAmount,
  type PaymentRequest,
} from '@stellar-paylink/sdk';

const BASE_URL =
  typeof window !== 'undefined' ? window.location.origin : 'https://stellarpaylink.app';

interface FormState {
  recipient: string;
  amount: string;
  asset: AssetSelection;
  memo: string;
  description: string;
  hasExpiry: boolean;
  expiryDays: string;
}

const INITIAL_FORM: FormState = {
  recipient: '',
  amount: '',
  asset: ASSETS[0],
  memo: '',
  description: '',
  hasExpiry: false,
  expiryDays: '7',
};

interface GeneratedLink {
  paymentRequest: PaymentRequest;
  url: string;
}

export default function CreatePage() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState<GeneratedLink | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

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
      const expiresAt = form.hasExpiry
        ? new Date(Date.now() + parseInt(form.expiryDays) * 24 * 60 * 60 * 1000)
        : undefined;

      const result = createPayLink(
        {
          recipient: form.recipient,
          amount: form.amount,
          asset: buildAsset(form.asset.code, form.asset.issuer),
          memo: form.memo || undefined,
          description: form.description || undefined,
          expiresAt,
        },
        BASE_URL
      );

      setGenerated(result);
      setCopiedMessage(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate payment link');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setGenerated(null);
    setForm(INITIAL_FORM);
    setError('');
    setCopiedMessage(false);
  }

  async function handleCopyAsMessage() {
    if (!generated) return;

    const lines = [
      'Payment Request',
      `Amount: ${formatPaymentAmount(
        generated.paymentRequest.amount,
        generated.paymentRequest.asset
      )}`,
      generated.paymentRequest.memo
        ? `Memo: ${generated.paymentRequest.memo}`
        : null,
      `Link: ${generated.url}`,
    ].filter(Boolean);

    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedMessage(true);
    window.setTimeout(() => setCopiedMessage(false), 2000);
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
            Create Payment Link
          </h1>
          <p className="text-text-secondary mt-2">
            Generate a shareable Stellar payment link in seconds.
          </p>
        </div>

        {!generated ? (
          <form onSubmit={handleGenerate} className="space-y-5">
            {/* Recipient */}
            <div>
              <label className="label">Recipient Wallet Address *</label>
              <input
                type="text"
                className="input-field font-mono text-sm"
                placeholder="GDQP2KPQG..."
                value={form.recipient}
                onChange={(e) => set('recipient', e.target.value)}
                required
              />
            </div>

            {/* Amount */}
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

            {/* Asset */}
            <div>
              <label className="label">Asset</label>
              <AssetSelector
                value={form.asset.code}
                onChange={(asset) => set('asset', asset)}
              />
            </div>

            {/* Memo */}
            <div>
              <label className="label">
                Memo
                <span className="text-text-muted font-normal ml-1">
                  (max 28 chars)
                </span>
              </label>
              <input
                type="text"
                className="input-field"
                maxLength={28}
                placeholder="e.g. invoice-001"
                value={form.memo}
                onChange={(e) => set('memo', e.target.value)}
              />
              <p className="text-text-muted text-xs mt-1">
                {form.memo.length}/28
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="label">Description</label>
              <textarea
                className="input-field resize-none"
                rows={3}
                placeholder="What is this payment for?"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>

            {/* Expiry */}
            <div className="card !p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-text-secondary text-sm font-medium">
                  Set expiry time
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={form.hasExpiry}
                    onChange={(e) => set('hasExpiry', e.target.checked)}
                  />
                  <div className="w-9 h-5 bg-white/10 peer-focus:ring-2 peer-focus:ring-brand-primary/40 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-primary" />
                </label>
              </div>
              {form.hasExpiry && (
                <div>
                  <label className="label">Expires in (days)</label>
                  <select
                    className="input-field"
                    value={form.expiryDays}
                    onChange={(e) => set('expiryDays', e.target.value)}
                  >
                    <option value="1">1 day</option>
                    <option value="3">3 days</option>
                    <option value="7">7 days</option>
                    <option value="14">14 days</option>
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                  </select>
                </div>
              )}
            </div>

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
                  Generating...
                </>
              ) : (
                'Generate Payment Link'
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
                  Payment link generated!
                </h2>
              </div>
              <p className="text-text-secondary text-sm ml-11">
                Share this link with anyone to request{' '}
                <strong className="text-text-primary">
                  {formatPaymentAmount(
                    generated.paymentRequest.amount,
                    generated.paymentRequest.asset
                  )}
                </strong>
              </p>
            </div>

            {/* Payment details */}
            <div className="card space-y-3">
              <h3 className="font-heading font-semibold text-text-primary text-sm">
                Payment details
              </h3>
              <DetailRow
                label="ID"
                value={generated.paymentRequest.id}
                mono
              />
              <DetailRow
                label="Recipient"
                value={`${generated.paymentRequest.recipient.slice(0, 8)}...${generated.paymentRequest.recipient.slice(-6)}`}
                mono
              />
              <DetailRow
                label="Amount"
                value={formatPaymentAmount(
                  generated.paymentRequest.amount,
                  generated.paymentRequest.asset
                )}
              />
              {generated.paymentRequest.memo && (
                <DetailRow label="Memo" value={generated.paymentRequest.memo} />
              )}
              {generated.paymentRequest.expiresAt && (
                <DetailRow
                  label="Expires"
                  value={generated.paymentRequest.expiresAt.toLocaleDateString()}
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
                caption="Scan to open payment page"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleCopyAsMessage}
                className="btn-secondary flex-1"
              >
                {copiedMessage ? 'Copied!' : 'Copy as message'}
              </button>
              <Link
                href={generated.url}
                className="btn-accent flex items-center justify-center gap-2 flex-1"
              >
                <ExternalLink className="w-4 h-4" />
                Preview Checkout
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
        className={`text-text-primary text-sm ${mono ? 'font-mono' : 'font-medium'}`}
      >
        {value}
      </span>
    </div>
  );
}
