import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
import { getAuth } from '@/lib/auth';
import { count, desc, eq, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DevStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

function getDevStore(): DevStore {
  const g = globalThis as unknown as { __okshipDevData?: DevStore };
  return (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
}

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const role = (session.user as { role?: string }).role ?? null;
  if (!isAdminUser({ email: session.user.email, role })) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, subCnt, ordCnt, revRow, leadCnt, whCnt, recentLeads, recentOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>`coalesce(sum(${orders.amountUsd}), 0)` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(50),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(25)
    ]);

    if (req.nextUrl.searchParams.get('format') === 'csv') {
      const csvLines = ['email,source,created_at', ...recentLeads.map((l) => `"${l.email.replace(/"/g, '""')}","${l.source}","${l.createdAt.toISOString()}"`)];
      return new Response(csvLines.join('\n') + '\n', {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="leads.csv"'
        }
      });
    }

    return NextResponse.json({
      persisted: true,
      kpis: {
        users: uCnt[0]?.n ?? 0,
        active_subscriptions: subCnt[0]?.n ?? 0,
        orders: ordCnt[0]?.n ?? 0,
        revenue_usd: Number(revRow[0]?.total ?? 0).toFixed(2),
        leads: leadCnt[0]?.n ?? 0,
        webhook_events: whCnt[0]?.n ?? 0
      },
      recent_leads: recentLeads,
      recent_orders: recentOrders
    });
  }
  const dev = getDevStore();
  if (req.nextUrl.searchParams.get('format') === 'csv') {
    const csvLines = [
      'email,source,created_at',
      ...dev.leads.map((l) => `"${l.email.replace(/"/g, '""')}","${l.source}","${l.createdAt}"`)
    ];
    return new Response(csvLines.join('\n') + '\n', {
      status: 200,
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="leads.csv"' }
    });
  }
  const devRev = dev.orders.reduce((sum, o) => sum + Number(o.amountUsd || 0), 0);
  return NextResponse.json({
    persisted: false,
    kpis: {
      users: 1,
      active_subscriptions: dev.orders.length > 0 ? 1 : 0,
      orders: dev.orders.length,
      revenue_usd: devRev.toFixed(2),
      leads: dev.leads.length,
      webhook_events: dev.webhookIds.size
    },
    recent_leads: dev.leads,
    recent_orders: dev.orders
  });
}
