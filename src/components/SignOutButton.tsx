'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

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
    <button
      type="button"
      disabled={busy}
      onClick={onSignOut}
      className="rounded-lg border border-[#232832] px-3 py-1.5 text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white disabled:opacity-60"
    >
      {busy ? 'Signing out…' : 'Sign Out'}
    </button>
  );
}
