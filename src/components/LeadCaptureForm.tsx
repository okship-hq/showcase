'use client';

import { useState, type FormEvent } from 'react';

export function LeadCaptureForm({ source = 'landing' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('busy');
    setMessage('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source })
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('err');
        setMessage(data.error ?? 'Could not save your email.');
        return;
      }
      setStatus('ok');
      setMessage(data.message ?? 'You are on the list.');
      setEmail('');
    } catch (err) {
      setStatus('err');
      setMessage((err as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        className="flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
      />
      <button
        type="submit"
        disabled={status === 'busy'}
        className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
      >
        {status === 'busy' ? 'Joining…' : 'Join Early Access'}
      </button>
      {message && (
        <p className={`w-full text-xs sm:col-span-2 ${status === 'err' ? 'text-[#fca5a5]' : 'text-[#6ee7b7]'}`}>
          {message}
        </p>
      )}
    </form>
  );
}
