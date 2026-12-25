'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AccountMenu({ email, name }: { email: string; name?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const initial = (name?.trim() || email)[0]?.toUpperCase() ?? 'U';

  const onSignOut = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/sign-out', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({})
      });
    } finally {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl border border-[#232832] bg-[#111419] px-3 py-1.5 text-xs text-white hover:border-[#10b981]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10b981]/20 font-mono text-[11px] font-semibold text-[#6ee7b7]">
          {initial}
        </span>
        <span className="max-w-[160px] truncate text-[#d4d4d8]">{email}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-[#232832] bg-[#111419] p-1.5 text-xs shadow-xl">
          <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Workspace
          </Link>
          <Link href="/pricing" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Pricing &amp; Plans
          </Link>
          <Link href="/admin" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-[#d4d4d8] hover:bg-[#1a1f29] hover:text-white">
            Founder Admin
          </Link>
          <div className="my-1 border-t border-[#232832]" />
          <button
            type="button"
            disabled={busy}
            onClick={onSignOut}
            className="w-full rounded-lg px-3 py-2 text-left text-[#fca5a5] hover:bg-[#1a1f29] disabled:opacity-60"
          >
            {busy ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>
      )}
    </div>
  );
}
