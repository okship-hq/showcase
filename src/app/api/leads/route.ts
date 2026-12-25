import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/db';
import { leads } from '@/db/schema';

interface DevLeadStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; source?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const source = (body.source ?? 'landing').slice(0, 64);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (isDbConfigured()) {
    await getDb()
      .insert(leads)
      .values({ id: `lead_${crypto.randomBytes(8).toString('hex')}`, email, source })
      .onConflictDoNothing({ target: leads.email });
    return NextResponse.json({ ok: true, persisted: true, message: 'Saved! We will be in touch soon.' });
  }
  const g = globalThis as unknown as { __okshipDevData?: DevLeadStore };
  const dev = (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
  if (!dev.leads.some((l) => l.email === email)) {
    dev.leads.unshift({ id: `lead_${crypto.randomBytes(6).toString('hex')}`, email, source, createdAt: new Date().toISOString() });
  }
  return NextResponse.json({
    ok: true,
    persisted: false,
    message: 'Captured in preview ledger (add DATABASE_URL to persist in Postgres).'
  });
}
