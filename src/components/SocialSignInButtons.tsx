'use client';

import { useState } from 'react';

export function SocialSignInButtons({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async (provider: 'github' | 'google') => {
    setBusy(provider);
    setError(null);
    try {
      const res = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, callbackURL })
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.message ?? data.error ?? `${provider} OAuth is not configured yet.`);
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
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('github')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'github' ? 'Redirecting…' : 'Continue with GitHub'}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('google')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'google' ? 'Redirecting…' : 'Continue with Google'}
      </button>
      {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
