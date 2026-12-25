'use client';

import { useEffect, useState } from 'react';

interface BillingStatus {
  configured: boolean;
  provider?: string;
  entitlement?: {
    hasAccess: boolean;
    plan: string;
    status: string;
    customerId: string | null;
    currentPeriodEnd: string | null;
  };
}

export function DashboardBillingBar() {
  const [state, setState] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState<'checkout' | 'portal' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/billing/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setState(d as BillingStatus);
      })
      .catch(() => {});
  }, []);

  if (!state?.configured || !state.entitlement) return null;
  const ent = state.entitlement;

  const launch = async (kind: 'checkout' | 'portal') => {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(`/api/billing/${kind}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? `Unable to open ${kind}.`);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">Subscription</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-base font-semibold capitalize text-white">{ent.plan}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                ent.hasAccess ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
              }`}
            >
              {ent.hasAccess ? ent.status : 'starter'}
            </span>
          </div>
          {ent.currentPeriodEnd && (
            <p className="mt-1 text-xs text-[#667085]">
              Renews / ends {new Date(ent.currentPeriodEnd).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {ent.customerId ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('portal')}
              className="rounded-xl border border-[#232832] px-4 py-2 text-xs font-medium text-white hover:border-[#10b981] disabled:opacity-60"
            >
              {busy === 'portal' ? 'Opening…' : 'Manage Billing'}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('checkout')}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {busy === 'checkout' ? 'Redirecting…' : 'Upgrade to Pro'}
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
