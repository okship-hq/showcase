import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { createBillingPortalUrl } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const ent = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  if (!ent.customerId) {
    return NextResponse.json({ error: 'No billing customer found for this account yet.' }, { status: 404 });
  }
  try {
    const res = await createBillingPortalUrl({
      customerId: ent.customerId,
      returnUrl: `${req.nextUrl.origin}/dashboard`
    });
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
