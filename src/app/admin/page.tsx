import Link from 'next/link';
import { AdminGrantCreditsForm } from '@/components/AdminGrantCreditsForm';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';
import { isAdminUser } from '@/lib/admin';
import { count, desc, eq, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login?next=/admin');
  const role = (session.user as { role?: string }).role ?? null;
  if (!isAdminUser({ email: session.user.email, role })) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-xl font-semibold text-white">403 — Admin Access Required</h1>
        <p className="mt-2 text-sm text-[#98a1b0]">
          Add <code className="font-mono text-white">{session.user.email}</code> to <code className="font-mono text-white">ADMIN_EMAILS</code> in <code className="font-mono text-white">.env.local</code>.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-xs text-[#10b981] hover:underline">← Back to dashboard</Link>
      </main>
    );
  }
  let kpis = { users: 0, activeSubs: 0, orders: 0, revenueUsd: '0.00', leads: 0, webhooks: 0 };
  let recentLeads: Array<{ id: string; email: string; source: string; createdAt: Date | string }> = [];
  let recentOrders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: Date | string }> = [];
  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, sCnt, oCnt, rRow, lCnt, wCnt, rLeads, rOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>`coalesce(sum(${orders.amountUsd}), 0)` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(20),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(20)
    ]);
    kpis = {
      users: uCnt[0]?.n ?? 0,
      activeSubs: sCnt[0]?.n ?? 0,
      orders: oCnt[0]?.n ?? 0,
      revenueUsd: Number(rRow[0]?.total ?? 0).toFixed(2),
      leads: lCnt[0]?.n ?? 0,
      webhooks: wCnt[0]?.n ?? 0
    };
    recentLeads = rLeads;
    recentOrders = rOrders;
  } else {
    const g = globalThis as unknown as {
      __okshipDevData?: {
        leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
        orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
        webhookIds: Set<string>;
      };
    };
    const dev = g.__okshipDevData;
    if (dev) {
      const devRev = dev.orders.reduce((s, o) => s + Number(o.amountUsd || 0), 0);
      kpis = {
        users: 1,
        activeSubs: dev.orders.length > 0 ? 1 : 0,
        orders: dev.orders.length,
        revenueUsd: devRev.toFixed(2),
        leads: dev.leads.length,
        webhooks: dev.webhookIds.size
      };
      recentLeads = dev.leads;
      recentOrders = dev.orders;
    }
  }
  const cards = [
    { label: 'Total Users', value: String(kpis.users) },
    { label: 'Active Pro', value: String(kpis.activeSubs) },
    { label: 'Revenue (USD)', value: '$' + kpis.revenueUsd },
    { label: 'Captured Leads', value: String(kpis.leads) }
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/dashboard" className="font-mono text-xs text-[#667085] hover:text-white">← Workspace</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">ShipPulse AI Founder Admin</h1>
        </div>
        <a
          href="/api/admin/overview?format=csv"
          className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono text-xs text-white hover:border-[#10b981]"
        >
          Export Leads CSV
        </a>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">{c.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white">{c.value}</div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
        <h2 className="text-sm font-semibold text-white">Grant Bonus Credits</h2>
        <AdminGrantCreditsForm />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Leads ({recentLeads.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentLeads.length === 0 ? (
              <p className="text-[#667085]">No leads captured yet.</p>
            ) : (
              recentLeads.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{l.email}</span>
                  <span className="font-mono text-[#667085]">{l.source}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Orders ({recentOrders.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentOrders.length === 0 ? (
              <p className="text-[#667085]">No paid orders recorded yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{o.customerEmail ?? o.provider}</span>
                  <span className="font-mono text-[#6ee7b7]">${o.amountUsd} · {o.status}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
