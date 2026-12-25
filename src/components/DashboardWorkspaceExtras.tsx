'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface CreditTx {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export function DashboardWorkspaceExtras() {
  const [credits, setCredits] = useState<{ balance: number; transactions: CreditTx[] } | null>(null);
  const [aiInfo, setAiInfo] = useState<{ enabled: boolean; model: string; live: boolean } | null>(null);
  const [buying, setBuying] = useState(false);
  const [creditErr, setCreditErr] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  const loadCredits = () => {
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance?: number; transactions?: CreditTx[] } | null) => {
        if (d && typeof d.balance === 'number') {
          setCredits({ balance: d.balance, transactions: d.transactions ?? [] });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCredits();
    fetch('/api/ai/generate')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean; model?: string; live?: boolean } | null) => {
        if (d?.enabled) {
          setAiInfo({ enabled: true, model: d.model ?? 'default', live: Boolean(d.live) });
        }
      })
      .catch(() => {});
  }, []);

  const buyCredits = async () => {
    setBuying(true);
    setCreditErr(null);
    try {
      const res = await fetch('/api/credits', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setCreditErr(data.error ?? 'Credit checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setCreditErr((err as Error).message);
    } finally {
      setBuying(false);
    }
  };

  const runAi = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setAiBusy(true);
    setAiErr(null);
    setOutput('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setAiErr(data.error ?? `AI error HTTP ${res.status}`);
        return;
      }
      if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          setOutput((prev) => prev + decoder.decode(value, { stream: true }));
        }
      }
      loadCredits();
    } catch (err) {
      setAiErr((err as Error).message);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <>
      {credits && (
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#667085]">AI Credits</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-white">{credits.balance} credits</div>
            </div>
            <button
              type="button"
              disabled={buying}
              onClick={buyCredits}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {buying ? 'Redirecting…' : 'Buy 500 Credits'}
            </button>
          </div>
          {creditErr && <p className="mt-2 text-xs text-[#fca5a5]">{creditErr}</p>}
          {credits.transactions.length > 0 && (
            <div className="mt-4 divide-y divide-[#1d222c] border-t border-[#232832] pt-3 text-xs">
              {credits.transactions.slice(0, 5).map((tx) => (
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
      )}

      {aiInfo?.enabled && (
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">AI Streaming Playground</h2>
            <span className="rounded-full bg-[#232832] px-2.5 py-0.5 font-mono text-[11px] text-[#98a1b0]">
              {aiInfo.live ? aiInfo.model : 'local mock stream'}
            </span>
          </div>
          <form onSubmit={runAi} className="mt-3 space-y-3">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask your AI workflow to draft copy, code, or insights..."
              className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiBusy || !prompt.trim()}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {aiBusy ? 'Streaming…' : credits ? 'Generate (1 credit)' : 'Generate'}
            </button>
          </form>
          {aiErr && <p className="mt-3 text-xs text-[#fca5a5]">{aiErr}</p>}
          {output && (
            <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-4 font-mono text-xs leading-relaxed text-[#d4d4d8]">
              {output}
            </pre>
          )}
        </section>
      )}
    </>
  );
}
