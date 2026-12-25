import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
import { getAuth } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { user } from '@/db/schema';
import { grantCredits } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const role = (session.user as { role?: string }).role ?? null;
  if (!isAdminUser({ email: session.user.email, role })) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as { email?: string; userId?: string; amount?: number; reason?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const amount = Number(body.amount ?? 0);
  const reason = (body.reason ?? 'admin.grant').slice(0, 80);
  if (!email || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Provide a valid email and positive amount.' }, { status: 400 });
  }
  if (!isDbConfigured()) {
    const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };
    const mappedId = gUsers.__okshipDevUsersByEmail?.get(email);
    const selfId = session.user.email.toLowerCase() === email ? session.user.id : undefined;
    const targetId = (body.userId ?? mappedId ?? selfId ?? email).trim();
    const res = await grantCredits(targetId, amount, reason);
    return NextResponse.json({ ok: true, persisted: false, email, userId: targetId, balance: res.balance });
  }
  const found = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!found[0]) {
    return NextResponse.json({ error: `No user found with email ${email}` }, { status: 404 });
  }
  const res = await grantCredits(found[0].id, amount, reason);
  return NextResponse.json({ ok: true, persisted: true, email, balance: res.balance });
}
