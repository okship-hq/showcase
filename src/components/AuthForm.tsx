'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SocialSignInButtons } from '@/components/SocialSignInButtons';

export function AuthForm({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'magic' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'magic') {
        const res = await fetch('/api/auth/sign-in/magic-link', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), callbackURL })
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
        if (!res.ok) {
          setError(data.message ?? data.error ?? 'Could not send magic link.');
          return;
        }
        setNotice('Magic link sent! Check your email inbox (or local server console in dev).');
        return;
      }

      const endpoint = mode === 'signup' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
      const payload =
        mode === 'signup'
          ? { name: name.trim() || email.split('@')[0], email: email.trim(), password, callbackURL }
          : { email: email.trim(), password, callbackURL };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.message ?? data.error ?? 'Authentication failed.');
        return;
      }
      router.push(callbackURL);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 rounded-xl border border-[#232832] bg-[#0b0d10] p-1 text-xs">
        {(
          [
            ['signin', 'Sign In'],
            ['magic', 'Magic Link'],
            ['signup', 'Sign Up']
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
              setNotice(null);
            }}
            className={
              mode === m
                ? 'rounded-lg bg-[#10b981] py-1.5 font-semibold text-[#052e16]'
                : 'rounded-lg py-1.5 text-[#98a1b0] hover:text-white'
            }
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        {mode === 'signup' && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        {mode !== 'magic' && (
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy
            ? 'Please wait…'
            : mode === 'magic'
              ? 'Send Magic Sign-In Link'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In with Email'}
        </button>
        {notice && (
          <p className="rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-2 text-xs text-[#6ee7b7]">
            {notice}
          </p>
        )}
        {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#232832]" />
        <span className="mx-3 text-[11px] uppercase tracking-wider text-[#667085]">or</span>
        <div className="flex-grow border-t border-[#232832]" />
      </div>

      <SocialSignInButtons callbackURL={callbackURL} />
    </div>
  );
}
