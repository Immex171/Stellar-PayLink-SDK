import Link from 'next/link';
import { ArrowLeft, Home, SearchX } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-24">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute left-1/2 top-[-180px] h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-brand-primary/10 blur-3xl" />
          <div className="absolute bottom-[-220px] right-[-120px] h-[360px] w-[360px] rounded-full bg-brand-accent/10 blur-3xl" />
        </div>

        <section className="card glow-primary relative z-10 w-full max-w-xl text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-primary/20 bg-brand-primary/10">
            <SearchX className="h-7 w-7 text-brand-primary" aria-hidden="true" />
          </div>

          <p className="badge-pending mx-auto mb-5 w-fit">404</p>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-text-primary sm:text-5xl">
            Page not found
          </h1>
          <p className="mx-auto mt-4 max-w-md text-text-secondary">
            The Stellar PayLink page you are looking for does not exist or may
            have moved.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/" className="btn-primary inline-flex items-center gap-2">
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
            <Link href="/create" className="btn-secondary inline-flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Create a link
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
