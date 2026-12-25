'use client';

import { useState, type FormEvent } from 'react';

export function AiPlayground() {
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [remaining, setRemaining] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setBusy(true);
    setError(null);
    setOutput('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      const rem = res.headers.get('x-credits-remaining');
      if (rem !== null) setRemaining(rem);
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? `Request failed (HTTP ${res.status})`);
        return;
      }
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">AI Streaming Playground</h2>
        {remaining !== null && (
          <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
            {remaining} credits left
          </span>
        )}
      </div>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask your AI workflow to generate copy, code, or analysis..."
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Streaming…' : 'Generate (1 credit)'}
        </button>
      </form>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
      {output && (
        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-4 font-mono text-xs leading-relaxed text-[#d4d4d8]">
          {output}
        </pre>
      )}
    </section>
  );
}
