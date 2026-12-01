'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { Zap } from 'lucide-react';

const links = [
  { href: '/create', label: 'Create Link' },
  { href: '/invoice', label: 'Invoice' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const pathname = usePathname();
  const isMainnet = process.env.NEXT_PUBLIC_STELLAR_NETWORK === 'mainnet';

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-bg-primary/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-heading font-bold text-text-primary group-hover:gradient-text transition-all">
            PayLink SDK
          </span>
          {!isMainnet && (
            <span className="rounded-full border border-status-warning/30 bg-status-warning/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-status-warning">
              Testnet
            </span>
          )}
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                pathname === link.href
                  ? 'bg-brand-primary/10 text-brand-primary'
                  : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="https://github.com/Immex171/Stellar-PayLink-SDK"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-sm !px-4 !py-2"
          >
            GitHub
          </Link>
          <Link href="/create" className="btn-primary text-sm !px-4 !py-2">
            Create Link
          </Link>
        </div>
      </div>
    </header>
  );
}
