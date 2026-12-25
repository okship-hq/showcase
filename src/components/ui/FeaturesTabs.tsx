'use client';

import { useState } from 'react';

const TABS = [
  {
    id: 'auth',
    label: 'Auth & Magic Links',
    headline: 'Passwordless, email, and OAuth on day one',
    summary: 'Better Auth 4-table Postgres schema with Email/Password, Magic Link sign-in, GitHub & Google OAuth, and protected workspace routes.',
    bullets: [
      'Zero vendor lock-in — users & sessions live in your Postgres database',
      'Magic Link sends via Resend in prod and logs locally in dev',
      'Pre-wired AccountMenu and Production Readiness Checklist'
    ]
  },
  {
    id: 'billing',
    label: 'Billing & MoR',
    headline: '4 global providers + subscriptions & one-time passes',
    summary: 'Switch between Stripe, Lemon Squeezy, Paddle, or Creem with HMAC-SHA256 verified webhooks, idempotent Postgres sync, and billing portal.',
    bullets: [
      'Both recurring subscriptions and one-time lifetime/credit packs',
      'Replay-safe webhook_events table prevents duplicate grants',
      'Local CLI webhook simulator tests your endpoint before deploy'
    ]
  },
  {
    id: 'ai',
    label: 'AI Credits & Streaming',
    headline: 'Monetize LLM workflows with atomic credit metering',
    summary: 'Ship OpenRouter or OpenAI streaming endpoints backed by atomic SQL credit decrements that prevent race-condition double spends.',
    bullets: [
      '25 free starter credits per user with full transaction ledger',
      'HTTP 402 paywall trigger when a user runs out of credits',
      'Built-in Founder Admin to inspect revenue, leads, and grant credits'
    ]
  },
  {
    id: 'discovery',
    label: 'SEO & AI Discovery',
    headline: 'Built to rank in Google, ChatGPT, Claude, and Perplexity',
    summary: 'Centralized SEO tags, Markdown blog with RSS and per-post OG images, llms.txt, AI crawler rules, and Accept: text/markdown negotiation.',
    bullets: [
      '100/100 deterministic launch audit before every release',
      'Zero-config Markdown blog + RSS 2.0 feed + dynamic PNG OG cards',
      'Compliance-ready Privacy, Terms, and Refund pages for MoR approval'
    ]
  }
] as const;

export function FeaturesTabs() {
  const [activeId, setActiveId] = useState<(typeof TABS)[number]['id']>('auth');
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];

  return (
    <section className="mx-auto max-w-5xl px-6 py-14">
      <div className="text-center">
        <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]">Everything Wired</span>
        <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
          Inspect the full production stack
        </h2>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveId(tab.id)}
            className={activeId === tab.id ? 'rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]' : 'rounded-lg px-3 py-1.5 text-[#98a1b0] hover:text-white border border-transparent'}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-8">
        <h3 className="text-xl font-semibold text-white">{active.headline}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">{active.summary}</p>
        <ul className="mt-4 grid gap-2.5 text-sm text-[#98a1b0] sm:grid-cols-3">
          {active.bullets.map((b) => (
            <li key={b} className="rounded-2xl border border-[#232832] bg-[#111419] p-6 p-4 text-xs leading-relaxed">
              <span className="mr-1.5 font-bold text-[#6ee7b7]">✓</span>
              {b}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
