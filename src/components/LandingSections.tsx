'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckoutButton } from '@/components/CheckoutButton';
import { LeadCaptureForm } from '@/components/LeadCaptureForm';

export function HeroPreviewCard() {
  return (
    <div className="mx-auto mt-12 max-w-4xl px-6">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-8 overflow-hidden p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-current/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]/80" />
            <span className="ml-2 font-mono text-[#667085]">okship-showcase.vercel.app/dashboard</span>
          </div>
          <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">100/100 Audit Ready</span>
        </div>
        <div className="grid gap-4 p-6 text-left md:grid-cols-3">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#667085]">AI Credits Ledger</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white">525 cr</div>
            <div className="mt-2 text-xs text-[#6ee7b7]">✓ Atomic SQL decrement · +500 via webhook</div>
          </div>
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#667085]">Auth &amp; Sessions</div>
            <div className="mt-1 text-base font-semibold text-white">Magic Link + OAuth</div>
            <div className="mt-2 text-xs text-[#98a1b0]">Better Auth + Drizzle Postgres + cookieCache</div>
          </div>
          <div className="rounded-2xl border border-[#10b981]/50 bg-[#111419] p-6 p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#6ee7b7]">AI Discovery</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white">25 / 25</div>
            <div className="mt-2 text-xs text-[#98a1b0]">llms.txt · Markdown · JSON-LD · RSS + OG</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SocialProofBar() {
  const badges = ['Next.js 16', 'Drizzle + Neon Postgres', 'Better Auth + Magic Links', '4 Billing Providers', 'AI Credits + Streaming', 'llms.txt Ready'];
  return (
    <section className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-[#667085]">
        <span className="font-medium uppercase tracking-wider">Production stack:</span>
        {badges.map((b) => (
          <span key={b} className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">
            {b}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ProblemSolutionSection() {
  return (
    <section className="mx-auto grid max-w-5xl gap-5 px-6 py-12 md:grid-cols-2">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#667085]">The Old Way</div>
        <h3 className="mt-2 text-lg font-semibold text-white">Weeks lost to boilerplate glue</h3>
        <ul className="mt-4 space-y-2.5 text-sm text-[#98a1b0]">
          <li>• Hand-wiring auth tables, magic links, and OAuth callbacks</li>
          <li>• Debugging webhook signatures, credit race conditions, and duplicate rows</li>
          <li>• Shipping without llms.txt, RSS/OG cards, security headers, or refund policies</li>
        </ul>
      </div>
      <div className="rounded-2xl border border-[#10b981]/50 bg-[#111419] p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#6ee7b7]">With ShipPulse AI</div>
        <h3 className="mt-2 text-lg font-semibold text-white">Launch-ready in one afternoon</h3>
        <ul className="mt-4 space-y-2.5 text-sm text-[#98a1b0]">
          <li>• Canonical Postgres schema + Email, Magic Link &amp; OAuth sign-in</li>
          <li>• Verified webhooks that auto-grant credits + atomic AI metering + Founder Admin</li>
          <li>• Audited for SEO, AI crawlers, Markdown negotiation, and MoR review</li>
        </ul>
      </div>
    </section>
  );
}

export function FeaturesGrid() {
  const items = [
    { num: '01', title: 'Auth & Postgres wired', desc: 'Better Auth 4-table schema, passwordless magic links, OAuth, cookieCache, and Drizzle Postgres ready on day one.' },
    { num: '02', title: 'Billing + atomic AI credits', desc: 'Subscriptions, one-time lifetime passes, HMAC-verified webhooks that auto-grant credits, and streaming AI.' },
    { num: '03', title: 'AI-discoverable & compliant', desc: 'Includes Markdown blog, RSS 2.0, dynamic PNG OG cards, llms.txt, JSON-LD, plus Privacy, Terms, and Refund pages.' }
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-5 px-6 py-14 md:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
          <div className="font-mono text-xs font-semibold text-[#6ee7b7]">{item.num}</div>
          <h3 className="mt-2 text-base font-semibold text-white">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">{item.desc}</p>
        </div>
      ))}
    </section>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const priceLabel = annual ? '$15/mo' : '$19/mo';
  const subLabel = annual ? 'Billed $180/year (save 20%)' : 'Billed monthly · cancel anytime';

  const starterFeatures = [
    '25 free starter AI credits',
    'Email, Magic Link & OAuth login',
    'Streaming AI workspace access',
    'Markdown blog & RSS feed',
    'Community support'
  ];
  const proFeatures = [
    '500 AI credits auto-granted on billing',
    'Priority streaming LLM access',
    'Instant HMAC webhook activation',
    'Self-serve Customer Billing Portal',
    'Email receipt & priority support'
  ];
  const lifetimeFeatures = [
    '2,000 AI credits granted immediately',
    'Pay once — zero recurring fees',
    'All future Pro features included',
    'Founder Admin & CSV leads export',
    'Direct founder onboarding support'
  ];

  return (
    <section id="pricing" className="mx-auto max-w-5xl px-6 py-16">
      <div className="text-center">
        <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">Transparent Pricing</span>
        <h2 className="mt-3 text-3xl font-semibold text-white">Simple, predictable plans</h2>
        <p className="mt-2 text-sm text-[#98a1b0]">Start free, subscribe monthly/yearly, or pay once for lifetime access.</p>
      </div>
      <div className="mt-6 flex justify-center">
        <div className="inline-flex rounded-xl border border-[#232832] bg-[#111419] p-1 text-xs">
          <button type="button" onClick={() => setAnnual(false)} className={annual ? 'rounded-lg px-3 py-1.5 text-[#98a1b0] hover:text-white' : 'rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]'}>
            Monthly
          </button>
          <button type="button" onClick={() => setAnnual(true)} className={annual ? 'rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]' : 'rounded-lg px-3 py-1.5 text-[#98a1b0] hover:text-white'}>
            Yearly · Save 20%
          </button>
        </div>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 flex flex-col justify-between">
          <div>
            <div className="text-sm font-medium text-[#98a1b0]">Starter</div>
            <div className="mt-2 text-4xl font-semibold tracking-tight text-white">$0</div>
            <p className="mt-1 text-xs text-[#667085]">Free forever · no card required</p>
            <ul className="mt-5 space-y-2.5 text-xs text-[#98a1b0]">
              {starterFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="text-[#6ee7b7] font-bold">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link href="/login" className="mt-7 inline-block text-center rounded-xl border border-[#232832] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#10b981]">
            Get Started Free
          </Link>
        </div>
        <div className="rounded-2xl border border-[#10b981]/50 bg-[#111419] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#6ee7b7]">Pro</span>
              <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">Most Popular</span>
            </div>
            <div className="mt-2 text-4xl font-semibold tracking-tight text-white">{priceLabel}</div>
            <p className="mt-1 text-xs text-[#667085]">{subLabel}</p>
            <ul className="mt-5 space-y-2.5 text-xs text-[#98a1b0]">
              {proFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="text-[#6ee7b7] font-bold">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <CheckoutButton
            label={annual ? 'Upgrade Yearly ($180/yr)' : 'Upgrade to Pro'}
            mode="subscription"
            className="mt-7 w-full rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
          />
        </div>
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-white">Lifetime Pass</span>
              <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">One-Time</span>
            </div>
            <div className="mt-2 text-4xl font-semibold tracking-tight text-white">$149</div>
            <p className="mt-1 text-xs text-[#667085]">Pay once · own forever</p>
            <ul className="mt-5 space-y-2.5 text-xs text-[#98a1b0]">
              {lifetimeFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="text-[#6ee7b7] font-bold">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <CheckoutButton
            label="Buy Lifetime Pass"
            mode="payment"
            className="mt-7 w-full rounded-xl border border-[#232832] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#10b981]"
          />
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-[#667085]">
        Instant HMAC-verified activation · Self-serve billing portal · 14-day refund policy
      </p>
    </section>
  );
}

export function TestimonialsSection() {
  const quotes = [
    { initials: 'AR', quote: 'Replaced two weekends of auth and webhook debugging with one clean, inspectable scaffold.', author: 'Alex Rivera', role: 'Indie Maker' },
    { initials: 'MC', quote: 'Our payment processor approved our compliance checklist on the very first review.', author: 'Maya Chen', role: 'Founder, SaaS Studio' },
    { initials: 'JB', quote: 'AI search crawlers actually read our llms.txt and Markdown docs out of the box.', author: 'Jordan Brooks', role: 'Solo Developer' }
  ];
  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <div className="grid gap-5 md:grid-cols-3">
        {quotes.map((q) => (
          <figure key={q.author} className="rounded-2xl border border-[#232832] bg-[#111419] p-6 flex flex-col justify-between">
            <blockquote className="text-sm leading-relaxed text-white">&ldquo;{q.quote}&rdquo;</blockquote>
            <figcaption className="mt-5 flex items-center gap-3 text-xs text-[#667085]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/20 font-mono text-[11px] font-semibold text-[#6ee7b7]">
                {q.initials}
              </span>
              <div>
                <div className="font-medium text-white">{q.author}</div>
                <div>{q.role}</div>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-14 text-center">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-8">
        <h2 className="text-2xl font-semibold text-white">Ready to launch with ShipPulse AI?</h2>
        <p className="mt-2 text-sm text-[#98a1b0]">Join the early-access list or open your live workspace right now.</p>
        <LeadCaptureForm source="cta" />
      </div>
    </section>
  );
}

export function FaqSection() {
  const faqs = [
    { q: 'Can I cancel anytime?', a: 'Yes — open the billing portal directly from your dashboard to cancel or change plans in one click.' },
    { q: 'What happens after I upgrade?', a: 'A signed webhook updates your subscription row idempotently in Postgres and automatically grants bonus AI credits.' },
    { q: 'How do AI credits work?', a: 'Every new account starts with 25 free credits. Each generation deducts 1 credit atomically in Postgres and you can top up anytime.' },
    { q: 'How do I get support?', a: 'Email support@okship-showcase.vercel.app and we respond within 24 hours.' }
  ];
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-center text-2xl font-semibold text-white">Frequently Asked Questions</h2>
      <div className="mt-6 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="rounded-2xl border border-[#232832] bg-[#111419] p-6 p-5 group">
            <summary className="cursor-pointer list-none text-sm font-semibold text-white flex items-center justify-between">
              <span>{f.q}</span>
              <span className="text-[#667085] transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
