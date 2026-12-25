import { NextRequest, NextResponse } from 'next/server';
import { getCreditBalance, listCreditTransactions } from '@/lib/credits';
import { getAuth } from '@/lib/auth';
import { createCheckoutUrl } from '@/lib/billing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
  const customerEmail = session.user.email;
  const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };
  (gUsers.__okshipDevUsersByEmail ??= new Map()).set(customerEmail.toLowerCase(), userId);
  const { balance, persisted } = await getCreditBalance(userId);
  const transactions = await listCreditTransactions(userId, 15);
  return NextResponse.json({ balance, persisted, transactions });
}

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
  const customerEmail = session.user.email;
  const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };
  (gUsers.__okshipDevUsersByEmail ??= new Map()).set(customerEmail.toLowerCase(), userId);
  try {
    const result = await createCheckoutUrl({
      userId,
      customerEmail,
      mode: 'payment',
      successUrl: `${req.nextUrl.origin}/dashboard?credits=purchased`,
      cancelUrl: `${req.nextUrl.origin}/dashboard?credits=cancelled`
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
