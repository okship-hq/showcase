'use client';

import { useState, type FormEvent } from 'react';

export function AdminGrantCreditsForm() {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('100');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), amount: Number(amount), reason: 'admin.grant' })
      });
      const data = (await res.json().catch(() => ({}))) as { balance?: number; error?: string };
      if (!res.ok) {
        setStatus(data.error ?? `Error HTTP ${res.status}`);
      } else {
        setStatus(`Granted ${amount} credits to ${email} (new balance: ${data.balance})`);
        setEmail('');
      }
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="user@company.com"
        className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 text-xs text-white placeholder-[#667085]"
      />
      <input
        type="number"
        min={1}
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-28 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 font-mono text-xs text-white"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
      >
        {busy ? 'Granting…' : 'Grant Credits'}
      </button>
      {status && <p className="text-xs text-[#98a1b0] sm:self-center">{status}</p>}
    </form>
  );
}
