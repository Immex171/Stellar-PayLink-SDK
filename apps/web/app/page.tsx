import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Zap,
  QrCode,
  Shield,
  ArrowRight,
  Link2,
  FileText,
  Globe,
  Code2,
} from 'lucide-react';

const features = [
  {
    icon: Link2,
    title: 'Payment Links',
    description:
      'Generate shareable payment links for XLM, USDC, or any custom Stellar asset in seconds. No server required.',
  },
  {
    icon: FileText,
    title: 'Professional Invoices',
    description:
      'Create structured invoices with customer details, due dates, and payment tracking.',
  },
  {
    icon: QrCode,
    title: 'QR Codes',
    description:
      'Every payment link comes with a scannable QR code — perfect for in-person payments.',
  },
  {
    icon: Shield,
    title: 'Built-in Validation',
    description:
      'Full validation of wallet addresses, amounts, memos, and expiry dates out of the box.',
  },
  {
    icon: Globe,
    title: 'Checkout Pages',
    description:
      'Public checkout pages your payers can open, connect their Stellar wallet, and pay.',
  },
  {
    icon: Code2,
    title: 'Open-source SDK',
    description:
      'TypeScript SDK with full type coverage. Embed payment links in any app in minutes.',
  },
];

const steps = [
  {
    step: '01',
    title: 'Create a payment link',
    description:
      'Enter your Stellar wallet address, amount, asset, and optional memo. Get a shareable link instantly.',
  },
  {
    step: '02',
    title: 'Share with anyone',
    description:
      'Copy the link, share the QR code, or embed the checkout URL in your app or email.',
  },
  {
    step: '03',
    title: 'Payer connects and pays',
    description:
      'The payer opens the link, connects their Stellar wallet, reviews the details, and confirms.',
  },
  {
    step: '04',
    title: 'Transaction confirmed',
    description:
      'View the transaction hash and Stellar explorer link. Payment marked as complete.',
  },
];

const sdkSnippet = `import { createPayLink } from '@stellar-paylink/sdk';

const { url } = createPayLink({
  recipient: 'GDQP2KPQGKIHY...W37',
  amount: '50',
  asset: buildAsset('XLM'),
  memo: 'invoice-001',
  description: 'Freelance design work',
});

console.log(url);
// https://stellarpaylink.app/pay/abc123?...`;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative flex-1 flex items-center pt-24 pb-32 px-4 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-brand-primary/5 blur-3xl" />
          <div className="absolute top-[-100px] left-1/3 w-[400px] h-[400px] rounded-full bg-brand-accent/5 blur-3xl" />
        </div>

        <div className="max-w-5xl mx-auto w-full text-center relative z-10 animate-fade-in">
          <div className="inline-flex items-center gap-2 badge badge-pending mb-8">
            <Zap className="w-3 h-3" />
            Open-source · Stellar · TypeScript
          </div>

          <h1 className="font-heading font-bold text-5xl sm:text-6xl md:text-7xl leading-tight tracking-tight text-text-primary mb-6">
            Stripe Payment Links,<br />
            <span className="gradient-text">built for Stellar.</span>
          </h1>

          <p className="text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            Generate payment links, invoices, and QR codes for XLM, USDC, or any
            Stellar asset. Open-source SDK — embed Stellar payments in any app
            in minutes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/create"
              className="btn-primary flex items-center gap-2 text-base px-8 py-4"
            >
              Create Payment Link
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/invoice"
              className="btn-secondary flex items-center gap-2 text-base px-8 py-4"
            >
              Create Invoice
            </Link>
          </div>

          <p className="text-text-muted text-sm mt-6">
            No account needed. No fees. 100% open-source.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4 bg-bg-secondary border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-text-primary mb-4">
              Everything you need for Stellar payments
            </h2>
            <p className="text-text-secondary text-lg max-w-xl mx-auto">
              A complete open-source payment toolkit for developers, freelancers,
              merchants, and communities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="card hover:border-white/10 transition-all duration-300 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center mb-4 group-hover:bg-brand-primary/20 transition-colors">
                    <Icon className="w-5 h-5 text-brand-primary" />
                  </div>
                  <h3 className="font-heading font-semibold text-text-primary mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-text-secondary text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-text-primary mb-4">
              How it works
            </h2>
            <p className="text-text-secondary text-lg">
              From payment link creation to confirmed transaction in 4 steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {steps.map((step) => (
              <div
                key={step.step}
                className="card flex gap-5 hover:border-white/10 transition-all duration-300"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-brand flex items-center justify-center font-heading font-bold text-white text-sm">
                  {step.step}
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-text-primary mb-1">
                    {step.title}
                  </h3>
                  <p className="text-text-secondary text-sm leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Developer SDK section */}
      <section className="py-24 px-4 bg-bg-secondary border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 badge badge-pending mb-6">
                <Code2 className="w-3 h-3" />
                TypeScript SDK
              </div>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl text-text-primary mb-4">
                Integrate Stellar payments{' '}
                <span className="gradient-text">in minutes</span>
              </h2>
              <p className="text-text-secondary leading-relaxed mb-6">
                The SDK handles payment link generation, parsing, validation,
                invoice creation, and Stellar transaction building — so you can
                focus on your product.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="https://github.com/Immex171/Stellar-PayLink-SDK"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex items-center gap-2 text-sm"
                >
                  View on GitHub
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/create" className="btn-secondary text-sm">
                  Try the Demo
                </Link>
              </div>
            </div>

            <div className="card glow-primary overflow-hidden">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-status-danger/60" />
                <div className="w-3 h-3 rounded-full bg-status-warning/60" />
                <div className="w-3 h-3 rounded-full bg-status-success/60" />
                <span className="text-text-muted text-xs ml-2">
                  generate-payment-link.ts
                </span>
              </div>
              <pre className="text-sm text-text-secondary font-mono overflow-x-auto">
                <code>{sdkSnippet}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-text-primary mb-4">
            Ready to accept Stellar payments?
          </h2>
          <p className="text-text-secondary text-lg mb-10">
            Generate your first payment link in under 60 seconds. No account.
            No setup. Fully open-source.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/create"
              className="btn-primary flex items-center gap-2 text-base px-8 py-4"
            >
              Create Payment Link
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/invoice" className="btn-secondary text-base px-8 py-4">
              Create Invoice
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
