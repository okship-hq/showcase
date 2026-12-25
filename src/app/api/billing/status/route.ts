import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { ACTIVE_BILLING_PROVIDER } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const entitlement = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  return NextResponse.json({ configured: true, provider: ACTIVE_BILLING_PROVIDER, entitlement });
}
