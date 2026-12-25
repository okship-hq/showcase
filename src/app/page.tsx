import Link from 'next/link';
import {
  CtaSection,
  FaqSection,
  FeaturesGrid,
  HeroPreviewCard,
  PricingSection,
  ProblemSolutionSection,
  SocialProofBar,
  TestimonialsSection
} from '@/components/LandingSections';
import { FeaturesTabs } from '@/components/ui/FeaturesTabs';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f4f4f5] relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.16),transparent_65%)]"
      />
      <header className="sticky top-0 z-40 border-b border-[#232832] bg-[#0b0d10]/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 font-mono text-sm font-semibold">
            <span className="inline-block h-2 w-2 rounded-full bg-[#10b981]" />
            <span>ShipPulse AI</span>
          </Link>
          <div className="flex items-center gap-5 text-xs text-[#98a1b0]">
            <Link href="/pricing" className="hover:underline">Pricing</Link>
            <Link href="/blog" className="hover:underline">Blog</Link>
            <Link href="/dashboard" className="hidden hover:underline sm:inline">Workspace</Link>
            <Link href="/login" className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60 px-3.5 py-1.5 text-xs">
              Sign In
            </Link>
          </div>
        </div>
      </header>
      <main className="relative">
        <section className="mx-auto max-w-4xl px-6 pb-4 pt-16 text-center sm:pt-24">
          <div className="mb-5 flex justify-center">
            <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">Theme: obsidian · AI-Discoverable SaaS</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">ShipPulse AI</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#98a1b0] sm:text-lg">
            Ship faster with an AI-discoverable, compliance-ready SaaS built on Next.js 16, Better Auth, Postgres, atomic AI credits, and signed billing webhooks.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60 px-6 py-3">
              Launch Workspace →
            </Link>
            <Link href="/pricing" className="rounded-xl border border-[#232832] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#10b981] px-6 py-3">
              View Pricing
            </Link>
          </div>
        </section>
        <HeroPreviewCard />
        <SocialProofBar />
        <ProblemSolutionSection />
        <FeaturesTabs />
        <FeaturesGrid />
        <PricingSection />
        <TestimonialsSection />
        <CtaSection />
        <FaqSection />
      </main>
      <footer className="border-t border-[#1d222c] bg-[#0b0d10] py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#667085]">
          <span>ShipPulse AI · Built with okship</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/refund" className="hover:underline">Refund</Link>
            <Link href="/blog/rss.xml" className="hover:underline">RSS</Link>
            <a href="mailto:support@okship-showcase.vercel.app" className="hover:underline">support@okship-showcase.vercel.app</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
