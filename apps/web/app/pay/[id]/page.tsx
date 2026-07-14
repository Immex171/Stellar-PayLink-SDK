'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Loader2,
  Wallet,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import {
  parsePayLink,
  formatPaymentAmount,
  isExpired,
  type PaymentRequest,
} from '@stellar-paylink/sdk';
import { useWallet } from '@/hooks/useWallet';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useAssetBalance } from '@/hooks/useAssetBalance';
import {
  sendXlmPayment,
  sendAssetPayment,
  getExplorerLink,
  addTrustline,
} from '@/lib/stellar/payments';

type PageState =
  | 'loading'
  | 'invalid'
  | 'expired'
  | 'deactivated'
  | 'ready'
  | 'connecting'
  | 'paying'
  | 'adding-trustline'
  | 'success'
  | 'failed';

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const { wallet, connect, disconnect } = useWallet();
  const { txHash, setTxHash } = usePaymentStatus();
  const balance = useAssetBalance();

  const [state, setState] = useState<PageState>('loading');
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const url = window.location.href;
    const result = parsePayLink(url);

    if (!result.valid) {
      setErrors(result.errors);
      if (result.errors.some((e) => e.toLowerCase().includes('expired'))) {
        setState('expired');
      } else {
        setState('invalid');
      }
      return;
    }

    const req = result.paymentRequest!;
    if (isExpired(req.expiresAt)) {
      setState('expired');
      return;
    }

    setPaymentRequest(req);
    setState('ready');
  }, [searchParams]);

  // Best-effort deactivation check — only meaningful when a database is
  // configured (see /api/payments/[id]); without one this always reports
  // not-found and the page falls back to its normal URL-only behavior.
  useEffect(() => {
    if (!paymentRequest) return;

    fetch(`/api/payments/${paymentRequest.id}`)
      .then((r) => r.json())
      .then((data: { found: boolean; status?: string; singleUse?: boolean }) => {
        if (!data.found) return;
        const usedUp = data.status === 'completed' && data.singleUse;
        if (usedUp || data.status === 'cancelled') {
          setState('deactivated');
        }
      })
      .catch(() => {});
  }, [paymentRequest]);

  useEffect(() => {
    if (wallet.connected && wallet.address && paymentRequest) {
      balance.refresh(wallet.address, paymentRequest.asset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.connected, wallet.address, paymentRequest]);

  async function handleConnectWallet() {
    setState('connecting');
    try {
      await connect();
      setState('ready');
    } catch {
      setState('ready');
    }
  }

  async function handleAddTrustline() {
    if (!paymentRequest || !wallet.address) return;

    setState('adding-trustline');
    setErrorMessage('');

    try {
      await addTrustline(wallet.address, paymentRequest.asset);
      await balance.refresh(wallet.address, paymentRequest.asset);
      setState('ready');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to add trustline. Please try again.'
      );
      setState('ready');
    }
  }

  async function handlePay() {
    if (!paymentRequest || !wallet.connected) return;

    if (balance.balance !== null && parseFloat(balance.balance) < parseFloat(paymentRequest.amount)) {
      setErrorMessage(
        `Insufficient ${paymentRequest.asset.code} balance. You have ${balance.balance}, but this payment requires ${paymentRequest.amount}.`
      );
      setState('failed');
      return;
    }

    setState('paying');
    setErrorMessage('');

    try {
      let hash: string;

      if (paymentRequest.asset.code === 'XLM') {
        hash = await sendXlmPayment({
          destination: paymentRequest.recipient,
          amount: paymentRequest.amount,
          memo: paymentRequest.memo,
          sourcePublicKey: wallet.address!,
        });
      } else {
        hash = await sendAssetPayment({
          destination: paymentRequest.recipient,
          amount: paymentRequest.amount,
          asset: paymentRequest.asset,
          memo: paymentRequest.memo,
          sourcePublicKey: wallet.address!,
        });
      }

      setTxHash(hash);
      setState('success');

      // Best-effort: tells the server to verify this on-chain and, if it
      // checks out, mark the link/invoice completed and fire its webhook.
      // Never blocks the success screen the payer is already looking at.
      fetch(`/api/payments/${paymentRequest.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txHash: hash }),
      }).catch(() => {});
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Transaction failed. Please try again.'
      );
      setState('failed');
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────────

  if (state === 'loading') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
        </div>
      </div>
    );
  }

  // ── Invalid ──────────────────────────────────────────────────────────────────

  if (state === 'invalid') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-md w-full card text-center py-10">
            <XCircle className="w-12 h-12 text-status-danger mx-auto mb-4" />
            <h1 className="font-heading font-bold text-xl text-text-primary mb-2">
              Invalid Payment Link
            </h1>
            <p className="text-text-secondary text-sm mb-6">
              This payment link is invalid or incomplete.
            </p>
            {errors.length > 0 && (
              <ul className="text-status-danger text-xs text-left space-y-1 mb-6 bg-status-danger/10 rounded-xl p-4">
                {errors.map((e, i) => (
                  <li key={i}>• {e}</li>
                ))}
              </ul>
            )}
            <Link href="/create" className="btn-primary">
              Create a New Link
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Expired ──────────────────────────────────────────────────────────────────

  if (state === 'expired') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-md w-full card text-center py-10">
            <Clock className="w-12 h-12 text-status-warning mx-auto mb-4" />
            <h1 className="font-heading font-bold text-xl text-text-primary mb-2">
              Payment Link Expired
            </h1>
            <p className="text-text-secondary text-sm mb-6">
              This payment link has passed its expiry date and is no longer
              valid.
            </p>
            <Link href="/create" className="btn-primary">
              Create a New Link
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Deactivated ──────────────────────────────────────────────────────────────

  if (state === 'deactivated') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-md w-full card text-center py-10">
            <XCircle className="w-12 h-12 text-status-warning mx-auto mb-4" />
            <h1 className="font-heading font-bold text-xl text-text-primary mb-2">
              Payment Link No Longer Active
            </h1>
            <p className="text-text-secondary text-sm mb-6">
              This link has already been paid or was cancelled by its creator.
            </p>
            <Link href="/create" className="btn-primary">
              Create a New Link
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Success ──────────────────────────────────────────────────────────────────

  if (state === 'success' && paymentRequest) {
    const explorerLink = txHash ? getExplorerLink(txHash) : null;

    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full space-y-5 animate-fade-in">
            <div className="card text-center py-10">
              <CheckCircle2 className="w-14 h-14 text-status-success mx-auto mb-4" />
              <h1 className="font-heading font-bold text-2xl text-text-primary mb-2">
                Payment Sent!
              </h1>
              <p className="text-text-secondary text-sm">
                Your payment of{' '}
                <strong className="text-text-primary">
                  {formatPaymentAmount(paymentRequest.amount, paymentRequest.asset)}
                </strong>{' '}
                was submitted to the Stellar network.
              </p>
            </div>

            <div className="card space-y-3">
              <DetailRow label="Amount" value={formatPaymentAmount(paymentRequest.amount, paymentRequest.asset)} />
              <DetailRow
                label="Recipient"
                value={`${paymentRequest.recipient.slice(0, 8)}...${paymentRequest.recipient.slice(-6)}`}
                mono
              />
              <DetailRow label="Asset" value={paymentRequest.asset.code} />
              {txHash && (
                <DetailRow label="Tx Hash" value={`${txHash.slice(0, 8)}...${txHash.slice(-6)}`} mono />
              )}
            </div>

            {explorerLink && (
              <a
                href={explorerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-accent flex items-center justify-center gap-2 w-full"
              >
                <ExternalLink className="w-4 h-4" />
                View on Stellar Expert
              </a>
            )}

            <Link href="/" className="btn-secondary flex items-center justify-center w-full">
              Back to Home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Ready / Paying / Failed ───────────────────────────────────────────────────

  if (!paymentRequest) return null;

  const expired = isExpired(paymentRequest.expiresAt);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full space-y-5">
          {/* Header */}
          <div className="text-center mb-2">
            <h1 className="font-heading font-bold text-2xl text-text-primary mb-1">
              Complete Payment
            </h1>
            <p className="text-text-secondary text-sm">
              Review the details below and confirm your payment.
            </p>
          </div>

          {/* Payment card */}
          <div className="card glow-primary">
            <div className="flex items-center justify-between mb-4">
              <span className="text-text-muted text-xs font-medium uppercase tracking-wider">
                Payment Request
              </span>
              <StatusBadge status={paymentRequest.status} />
            </div>

            <div className="text-center py-4 mb-4 border-y border-white/5">
              <p className="text-text-muted text-sm mb-1">Amount</p>
              <p className="font-heading font-bold text-4xl text-text-primary">
                {paymentRequest.amount}
                <span className="text-brand-accent text-2xl ml-2">
                  {paymentRequest.asset.code}
                </span>
              </p>
            </div>

            <div className="space-y-2.5">
              <DetailRow
                label="To"
                value={`${paymentRequest.recipient.slice(0, 10)}...${paymentRequest.recipient.slice(-8)}`}
                mono
              />
              {paymentRequest.memo && (
                <DetailRow label="Memo" value={paymentRequest.memo} />
              )}
              {paymentRequest.description && (
                <DetailRow label="For" value={paymentRequest.description} />
              )}
              {paymentRequest.expiresAt && (
                <DetailRow
                  label="Expires"
                  value={paymentRequest.expiresAt.toLocaleDateString()}
                  warning={expired}
                />
              )}
            </div>
          </div>

          {/* Expired warning */}
          {expired && (
            <div className="flex items-start gap-3 rounded-xl bg-status-warning/10 border border-status-warning/20 p-4">
              <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
              <p className="text-status-warning text-sm">
                This payment link has expired. Contact the sender for a new one.
              </p>
            </div>
          )}

          {/* Error */}
          {state === 'failed' && errorMessage && (
            <div className="flex items-start gap-3 rounded-xl bg-status-danger/10 border border-status-danger/20 p-4">
              <XCircle className="w-5 h-5 text-status-danger flex-shrink-0 mt-0.5" />
              <p className="text-status-danger text-sm">{errorMessage}</p>
            </div>
          )}

          {/* Wallet info */}
          {wallet.connected && (
            <div className="card !py-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-status-success" />
                  <span className="text-text-secondary text-sm">
                    {wallet.address?.slice(0, 8)}...{wallet.address?.slice(-6)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={disconnect}
                  className="text-text-muted hover:text-text-primary text-xs transition-colors"
                >
                  Disconnect
                </button>
              </div>
              {balance.hasChecked && balance.trustlineEstablished && balance.balance !== null && (
                <p className="text-text-muted text-xs">
                  Balance: {balance.balance} {paymentRequest.asset.code}
                </p>
              )}
            </div>
          )}

          {/* Balance check failed */}
          {wallet.connected && balance.hasChecked && balance.error && (
            <div className="flex items-start gap-3 rounded-xl bg-status-danger/10 border border-status-danger/20 p-4">
              <XCircle className="w-5 h-5 text-status-danger flex-shrink-0 mt-0.5" />
              <p className="text-status-danger text-sm">
                Couldn&apos;t check your wallet balance: {balance.error}
              </p>
            </div>
          )}

          {/* Missing trustline */}
          {wallet.connected &&
            balance.hasChecked &&
            !balance.error &&
            paymentRequest.asset.code !== 'XLM' &&
            !balance.trustlineEstablished && (
              <div className="flex items-start gap-3 rounded-xl bg-status-warning/10 border border-status-warning/20 p-4">
                <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-status-warning text-sm mb-2">
                    Your wallet doesn&apos;t have a trustline for {paymentRequest.asset.code} yet.
                    You need one before you can receive or send this asset.
                  </p>
                  <button
                    type="button"
                    onClick={handleAddTrustline}
                    disabled={state === 'adding-trustline'}
                    className="btn-secondary !py-2 text-sm disabled:opacity-50"
                  >
                    {state === 'adding-trustline' ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Adding trustline...
                      </span>
                    ) : (
                      `Add ${paymentRequest.asset.code} Trustline`
                    )}
                  </button>
                </div>
              </div>
            )}

          {/* Insufficient balance */}
          {wallet.connected &&
            balance.hasChecked &&
            !balance.error &&
            balance.trustlineEstablished &&
            balance.balance !== null &&
            parseFloat(balance.balance) < parseFloat(paymentRequest.amount) && (
              <div className="flex items-start gap-3 rounded-xl bg-status-danger/10 border border-status-danger/20 p-4">
                <XCircle className="w-5 h-5 text-status-danger flex-shrink-0 mt-0.5" />
                <p className="text-status-danger text-sm">
                  Insufficient {paymentRequest.asset.code} balance. You have{' '}
                  {balance.balance}, but this payment requires {paymentRequest.amount}.
                  {paymentRequest.asset.code === 'XLM'
                    ? ' Fund your wallet with more XLM to continue.'
                    : ` Acquire more ${paymentRequest.asset.code} to continue.`}
                </p>
              </div>
            )}

          {/* Action buttons */}
          {!wallet.connected ? (
            <button
              type="button"
              onClick={handleConnectWallet}
              disabled={state === 'connecting' || expired}
              className="btn-primary w-full flex items-center justify-center gap-2 !py-4 disabled:opacity-50"
            >
              {state === 'connecting' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Wallet className="w-4 h-4" />
                  Connect Stellar Wallet
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePay}
              disabled={
                state === 'paying' ||
                expired ||
                !balance.hasChecked ||
                !!balance.error ||
                !balance.trustlineEstablished ||
                (balance.balance !== null && parseFloat(balance.balance) < parseFloat(paymentRequest.amount))
              }
              className="btn-primary w-full flex items-center justify-center gap-2 !py-4 disabled:opacity-50"
            >
              {state === 'paying' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting Transaction...
                </>
              ) : (
                `Pay ${formatPaymentAmount(paymentRequest.amount, paymentRequest.asset)}`
              )}
            </button>
          )}

          <p className="text-text-muted text-xs text-center">
            Transactions are processed on the Stellar{' '}
            {process.env.NEXT_PUBLIC_STELLAR_NETWORK === 'mainnet'
              ? 'mainnet'
              : 'testnet'}
            . Verify all details before confirming.
          </p>
        </div>
      </main>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono,
  warning,
}: {
  label: string;
  value: string;
  mono?: boolean;
  warning?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
      <span className="text-text-muted text-sm">{label}</span>
      <span
        className={`text-sm ${mono ? 'font-mono text-xs' : 'font-medium'} ${warning ? 'text-status-warning' : 'text-text-primary'}`}
      >
        {value}
      </span>
    </div>
  );
}
