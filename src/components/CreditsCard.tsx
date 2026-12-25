'use client';

import { useEffect, useState } from 'react';

interface CreditTx {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export function CreditsCard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<CreditTx[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance?: number; transactions?: CreditTx[] } | null) => {
        if (d && typeof d.balance === 'number') {
          setBalance(d.balance);
          setTransactions(d.transactions ?? []);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (balance === null) return null;

  const buyCredits = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/credits', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Credit checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">AI Credits</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white">{balance} credits</div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={buyCredits}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Redirecting…' : 'Buy 500 Credits'}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
      {transactions.length > 0 && (
        <div className="mt-4 divide-y divide-[#1d222c] border-t border-[#232832] pt-3 text-xs">
          {transactions.slice(0, 5).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between py-2">
              <span className="font-mono text-[#98a1b0]">{tx.reason}</span>
              <span className={tx.delta >= 0 ? 'font-mono text-[#6ee7b7]' : 'font-mono text-[#fbbf24]'}>
                {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
