'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Link2,
  FileText,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  ExternalLink,
  Search,
  Download,
  Ban,
  Loader2,
  Info,
  ArrowLeftRight,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { type PaymentStatus } from '@stellar-paylink/sdk';
import { useWallet } from '@/hooks/useWallet';
import { getPaymentHistory } from '@/lib/stellar/payments';
import { getExplorerLink } from '@/lib/stellar/explorer';
import type { SavedLink } from '@/lib/db/links';
import type { SavedInvoice } from '@/lib/db/invoices';

interface PaymentRecord {
  id: string;
  type: 'link' | 'invoice' | 'payment';
  title: string;
  amount: string;
  asset: string;
  recipient: string;
  status: PaymentStatus;
  createdAt: Date;
  txHash?: string;
}

function linkToRecord(link: SavedLink): PaymentRecord {
  return {
    id: link.id,
    type: 'link',
    title: 'Payment Link',
    amount: link.amount,
    asset: link.assetCode,
    recipient: link.recipient,
    status: link.status,
    createdAt: new Date(link.createdAt),
    txHash: link.txHash ?? undefined,
  };
}

function invoiceToRecord(invoice: SavedInvoice): PaymentRecord {
  return {
    id: invoice.id,
    type: 'invoice',
    title: invoice.title,
    amount: invoice.amount,
    asset: invoice.assetCode,
    recipient: invoice.recipient,
    status: invoice.status,
    createdAt: new Date(invoice.createdAt),
    txHash: invoice.txHash ?? undefined,
  };
}

function toCsv(records: PaymentRecord[]): string {
  const header = ['id', 'type', 'title', 'amount', 'asset', 'recipient', 'status', 'createdAt', 'txHash'];
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = records.map((r) =>
    [
      r.id,
      r.type,
      r.title,
      r.amount,
      r.asset,
      r.recipient,
      r.status,
      r.createdAt.toISOString(),
      r.txHash ?? '',
    ]
      .map((v) => escape(String(v)))
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

function downloadCsv(records: PaymentRecord[]) {
  const csv = toCsv(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `stellar-paylink-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function DashboardPage() {
  const { wallet, connect } = useWallet();
  const [records, setRecords] = useState<PaymentRecord[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');
  const [search, setSearch] = useState('');

  const loadRecords = useCallback(async (address: string) => {
    setLoading(true);
    try {
      const [linksRes, invoicesRes] = await Promise.all([
        fetch(`/api/links?recipient=${encodeURIComponent(address)}`).then((r) => r.json()),
        fetch(`/api/invoices?recipient=${encodeURIComponent(address)}`).then((r) => r.json()),
      ]);

      setDbConfigured(!!linksRes.configured);

      if (linksRes.configured) {
        const linkRecords = (linksRes.links as SavedLink[]).map(linkToRecord);
        const invoiceRecords = (invoicesRes.invoices as SavedInvoice[]).map(invoiceToRecord);
        setRecords(
          [...linkRecords, ...invoiceRecords].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
          )
        );
      } else {
        // No database configured — fall back to the payer's real on-chain
        // history so the dashboard still shows something genuine rather
        // than placeholder data.
        const history = await getPaymentHistory(address, 50);
        setRecords(
          history.map((p) => ({
            id: p.id,
            type: 'payment',
            title: `From ${p.from.slice(0, 6)}...${p.from.slice(-4)}`,
            amount: p.amount,
            asset: p.assetCode,
            recipient: p.to,
            status: p.successful ? 'completed' : 'failed',
            createdAt: new Date(p.createdAt),
            txHash: p.hash,
          }))
        );
      }
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (wallet.connected && wallet.address) {
      loadRecords(wallet.address);
    }
  }, [wallet.connected, wallet.address, loadRecords]);

  async function handleUpdateStatus(id: string, status: 'completed' | 'cancelled') {
    setUpdating(id);
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok && wallet.address) {
        await loadRecords(wallet.address);
      }
    } finally {
      setUpdating(null);
    }
  }

  const totalReceived = records
    .filter((r) => r.status === 'completed' && r.asset === 'XLM')
    .reduce((sum, r) => sum + parseFloat(r.amount), 0);

  const pending = records.filter((r) => r.status === 'pending').length;
  const completed = records.filter((r) => r.status === 'completed').length;
  const expired = records.filter((r) => r.status === 'expired').length;

  const searchLower = search.trim().toLowerCase();
  const filtered = records
    .filter((r) => filter === 'all' || r.status === filter)
    .filter(
      (r) =>
        !searchLower ||
        r.title.toLowerCase().includes(searchLower) ||
        r.recipient.toLowerCase().includes(searchLower) ||
        r.amount.includes(searchLower) ||
        r.id.toLowerCase().includes(searchLower) ||
        (r.txHash ?? '').toLowerCase().includes(searchLower)
    );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading font-bold text-3xl text-text-primary">
              Dashboard
            </h1>
            <p className="text-text-secondary mt-1">
              Track your payment links and invoices.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/create" className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" />
              New Link
            </Link>
            <Link href="/invoice" className="btn-secondary flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4" />
              New Invoice
            </Link>
          </div>
        </div>

        {/* Wallet status */}
        {!wallet.connected ? (
          <div className="card mb-8 flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-text-primary mb-0.5">
                Connect your Stellar wallet
              </h3>
              <p className="text-text-secondary text-sm">
                Connect to see your real transaction history from the Stellar network.
              </p>
            </div>
            <button
              type="button"
              onClick={connect}
              className="btn-primary text-sm flex-shrink-0"
            >
              Connect Wallet
            </button>
          </div>
        ) : (
          <div className="card mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-status-success" />
              <span className="text-text-secondary text-sm">
                {wallet.address?.slice(0, 12)}...{wallet.address?.slice(-8)}
              </span>
            </div>
            <span className="badge badge-success">Connected</span>
          </div>
        )}

        {wallet.connected && dbConfigured === false && (
          <div className="flex items-start gap-3 rounded-xl bg-brand-primary/5 border border-brand-primary/20 p-4 mb-8">
            <Info className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
            <p className="text-text-secondary text-sm">
              No database configured, so links and invoices you create aren&apos;t saved for
              listing here. Showing your real Stellar payment history instead. Set{' '}
              <code className="text-text-primary">DATABASE_URL</code> (see{' '}
              <code className="text-text-primary">.env.example</code>) to track created links
              and invoices with their own status.
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Received"
            value={`${totalReceived.toLocaleString()} XLM`}
            icon={TrendingUp}
            accent
          />
          <StatCard label="Completed" value={String(completed)} icon={CheckCircle2} success />
          <StatCard label="Pending" value={String(pending)} icon={Clock} warning />
          <StatCard label="Expired" value={String(expired)} icon={XCircle} muted />
        </div>

        {/* Filters + search + export */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 flex-1">
            {(['all', 'pending', 'completed', 'failed', 'expired'] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`flex-shrink-0 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    filter === f
                      ? 'bg-brand-primary text-white'
                      : 'bg-white/5 text-text-secondary hover:bg-white/10'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              )
            )}
          </div>
          <div className="relative flex-shrink-0 w-full sm:w-56">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search records..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field !pl-9 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => downloadCsv(filtered)}
            disabled={filtered.length === 0}
            className="btn-secondary flex items-center gap-2 text-sm flex-shrink-0 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {/* Records */}
        {loading ? (
          <div className="card text-center py-16">
            <Loader2 className="w-8 h-8 text-brand-primary animate-spin mx-auto" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16">
            <Link2 className="w-10 h-10 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No records found.</p>
            <Link href="/create" className="btn-primary inline-flex mt-4 text-sm">
              Create your first link
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onUpdateStatus={dbConfigured ? handleUpdateStatus : undefined}
                updating={updating === record.id}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
  success,
  warning,
  muted,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
  success?: boolean;
  warning?: boolean;
  muted?: boolean;
}) {
  const color = accent
    ? 'text-brand-primary'
    : success
    ? 'text-status-success'
    : warning
    ? 'text-status-warning'
    : 'text-text-muted';

  return (
    <div className="card">
      <div className={`w-8 h-8 rounded-lg ${accent ? 'bg-brand-primary/10' : 'bg-white/5'} flex items-center justify-center mb-3`}>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <p className="font-heading font-bold text-xl text-text-primary">{value}</p>
      <p className="text-text-muted text-xs mt-0.5">{label}</p>
    </div>
  );
}

function RecordCard({
  record,
  onUpdateStatus,
  updating,
}: {
  record: PaymentRecord;
  onUpdateStatus?: (id: string, status: 'completed' | 'cancelled') => void;
  updating: boolean;
}) {
  const explorerLink = record.txHash ? getExplorerLink(record.txHash) : null;
  const payUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/pay/${record.id}`;
  const canUpdateStatus =
    record.type === 'invoice' && record.status === 'pending' && !!onUpdateStatus;

  const Icon = record.type === 'invoice' ? FileText : record.type === 'payment' ? ArrowLeftRight : Link2;

  return (
    <div className="card hover:border-white/10 transition-all duration-200">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              record.type === 'invoice'
                ? 'bg-brand-accent/10'
                : 'bg-brand-primary/10'
            }`}
          >
            <Icon
              className={`w-4 h-4 ${record.type === 'invoice' ? 'text-brand-accent' : 'text-brand-primary'}`}
            />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-text-primary text-sm truncate">
              {record.title}
            </p>
            <p className="text-text-muted text-xs mt-0.5">
              {record.createdAt.toLocaleDateString()} · {record.amount} {record.asset}
            </p>
            {record.txHash && (
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-text-muted text-xs font-mono">
                  {record.txHash.slice(0, 8)}...{record.txHash.slice(-6)}
                </span>
                <CopyButton text={record.txHash} label="" className="!p-0.5" />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={record.status} />
          <div className="flex items-center gap-1">
            {record.type !== 'payment' && <CopyButton text={payUrl} label="" className="!p-1" />}
            {explorerLink && (
              <a
                href={explorerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-text-muted hover:text-text-primary transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {canUpdateStatus && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdateStatus!(record.id, 'completed')}
            className="btn-secondary !py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Mark as paid
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdateStatus!(record.id, 'cancelled')}
            className="btn-secondary !py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Ban className="w-3.5 h-3.5" />
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
