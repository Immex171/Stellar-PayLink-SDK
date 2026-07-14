'use client';

import { useState, useEffect } from 'react';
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
  RefreshCw,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { formatPaymentAmount, type PaymentRequest, type PaymentStatus } from '@stellar-paylink/sdk';
import { useWallet } from '@/hooks/useWallet';
import { getPaymentHistory } from '@/lib/stellar/payments';
import { getExplorerLink } from '@/lib/stellar/explorer';

interface PaymentRecord {
  id: string;
  type: 'link' | 'invoice';
  title: string;
  amount: string;
  asset: string;
  recipient: string;
  status: PaymentStatus;
  createdAt: Date;
  txHash?: string;
}

const MOCK_RECORDS: PaymentRecord[] = [
  {
    id: 'abc-123',
    type: 'link',
    title: 'Payment Link',
    amount: '50',
    asset: 'XLM',
    recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
    status: 'completed',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    txHash: 'abc123def456',
  },
  {
    id: 'def-456',
    type: 'invoice',
    title: 'Website Redesign Invoice',
    amount: '1500',
    asset: 'XLM',
    recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
    status: 'pending',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
  {
    id: 'ghi-789',
    type: 'link',
    title: 'Donation Link',
    amount: '10',
    asset: 'USDC',
    recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
    status: 'expired',
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
  },
];

export default function DashboardPage() {
  const { wallet, connect } = useWallet();
  const [records] = useState<PaymentRecord[]>(MOCK_RECORDS);
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');

  const totalReceived = records
    .filter((r) => r.status === 'completed' && r.asset === 'XLM')
    .reduce((sum, r) => sum + parseFloat(r.amount), 0);

  const pending = records.filter((r) => r.status === 'pending').length;
  const completed = records.filter((r) => r.status === 'completed').length;
  const expired = records.filter((r) => r.status === 'expired').length;

  const filtered =
    filter === 'all' ? records : records.filter((r) => r.status === filter);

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

        {/* Filters */}
        <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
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

        {/* Records */}
        {filtered.length === 0 ? (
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
              <RecordCard key={record.id} record={record} />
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

function RecordCard({ record }: { record: PaymentRecord }) {
  const explorerLink = record.txHash ? getExplorerLink(record.txHash) : null;
  const payUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/pay/${record.id}`;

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
            {record.type === 'invoice' ? (
              <FileText className="w-4 h-4 text-brand-accent" />
            ) : (
              <Link2 className="w-4 h-4 text-brand-primary" />
            )}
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
            <CopyButton text={payUrl} label="" className="!p-1" />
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
    </div>
  );
}
