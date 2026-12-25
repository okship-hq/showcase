'use client';

import { useEffect } from 'react';

export function Toast({
  message,
  tone = 'success',
  onDismiss
}: {
  message: string | null;
  tone?: 'success' | 'error' | 'info';
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  const toneCls =
    tone === 'error'
      ? 'border-red-500/40 bg-red-950/90 text-red-200'
      : tone === 'info'
        ? 'border-[#232832] bg-[#111419] text-white'
        : 'border-[#10b981]/50 bg-[#052e16] text-[#d1fae5]';

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${toneCls}`}
    >
      <span>{message}</span>
      <button type="button" onClick={onDismiss} className="opacity-70 hover:opacity-100">
        ✕
      </button>
    </div>
  );
}
