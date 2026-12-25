'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function CheckoutButton({
  label = 'Upgrade to Pro',
  priceId,
  mode = 'subscription',
  className
}: {
  label?: string;
  priceId?: string;
  mode?: 'subscription' | 'payment';
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ priceId, mode })
      });
      if (res.status === 401) {
        router.push('/login?next=/pricing');
        return;
      }
      if (res.status === 404) {
        router.push('/login');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Billing checkout is not configured yet.');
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
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className={
          className ??
          'mt-6 inline-block rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60'
        }
      >
        {busy ? 'Redirecting…' : label}
      </button>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
