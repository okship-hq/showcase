import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutUrl } from '@/lib/billing';
import { getAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string; priceId?: string; mode?: 'subscription' | 'payment' };
    const origin = req.nextUrl.origin;
    const session = await getAuth().api.getSession({ headers: req.headers });
    if (!session) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const userId = session.user.id;
    const customerEmail = body.email ?? session.user.email;
    const result = await createCheckoutUrl({
      userId,
      customerEmail,
      priceId: body.priceId,
      mode: body.mode === 'payment' ? 'payment' : 'subscription',
      successUrl: `${origin}/dashboard?billing=success`,
      cancelUrl: `${origin}/pricing?billing=cancelled`
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
