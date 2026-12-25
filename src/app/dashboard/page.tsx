import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';
import { AccountMenu } from '@/components/AccountMenu';
import { DashboardBillingBar } from '@/components/DashboardBillingBar';
import { DashboardWorkspaceExtras } from '@/components/DashboardWorkspaceExtras';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login?next=/dashboard');

  const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };
  (gUsers.__okshipDevUsersByEmail ??= new Map()).set(session.user.email.toLowerCase(), session.user.id);

  const adminList = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const showDevChecklist =
    process.env.NODE_ENV !== 'production' ||
    adminList.includes(session.user.email.toLowerCase());

  const checklist = [
    {
      label: 'Database (DATABASE_URL)',
      ready: Boolean(process.env.DATABASE_URL),
      hint: 'Run okship db setup --json or set DATABASE_URL in .env.local'
    },
    {
      label: 'Auth Secret (BETTER_AUTH_SECRET)',
      ready: Boolean(process.env.BETTER_AUTH_SECRET),
      hint: 'Auto-generated in .env.local by okship add auth'
    },
    {
      label: 'Billing Key (Stripe / Lemon Squeezy / Paddle / Creem)',
      ready: Boolean(
        process.env.STRIPE_SECRET_KEY ||
          process.env.LEMONSQUEEZY_API_KEY ||
          process.env.PADDLE_API_KEY ||
          process.env.CREEM_API_KEY
      ),
      hint: 'Run okship billing setup --json to configure Stripe automatically'
    },
    {
      label: 'Email (RESEND_API_KEY)',
      ready: Boolean(process.env.RESEND_API_KEY),
      hint: 'Set RESEND_API_KEY in .env.local for magic links, welcome & receipt emails'
    },
    {
      label: 'AI Provider (OPENROUTER_API_KEY / OPENAI_API_KEY)',
      ready: Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY),
      hint: 'Optional — local dev mock streaming works until you add a live key'
    }
  ];

  const readyCount = checklist.filter((c) => c.ready).length;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/" className="font-mono text-xs text-[#667085] hover:text-white">ShipPulse AI</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">Workspace</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/pricing" className="text-xs text-[#98a1b0] hover:text-white">Pricing</Link>
          <Link href="/admin" className="text-xs text-[#98a1b0] hover:text-white">Admin</Link>
          <AccountMenu email={session.user.email} name={session.user.name} />
        </div>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Signed In</div>
          <div className="mt-1 truncate text-sm font-semibold text-white">{session.user.name || session.user.email}</div>
          <div className="mt-1 truncate font-mono text-[11px] text-[#6ee7b7]">{session.user.email}</div>
        </div>
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Workspace Status</div>
          <div className="mt-1 font-mono text-lg font-semibold text-white">
            {showDevChecklist ? `${readyCount} / ${checklist.length} configured` : 'Live & Ready'}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#232832]">
            <div
              className="h-full rounded-full bg-[#10b981]"
              style={{ width: showDevChecklist ? `${Math.round((readyCount / checklist.length) * 100)}%` : '100%' }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#667085]">Quick Links</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Link href="/pricing" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Upgrade
            </Link>
            <Link href="/blog" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Blog
            </Link>
            <Link href="/admin" className="rounded-lg border border-[#232832] px-2.5 py-1 text-[#d4d4d8] hover:border-[#10b981]">
              Admin
            </Link>
          </div>
        </div>
      </section>

      <DashboardBillingBar />
      <DashboardWorkspaceExtras />

      {showDevChecklist && (
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Production Readiness Checklist (Admin &amp; Dev)</h2>
          <p className="mt-1 text-xs text-[#667085]">Shows env var presence only (values are never exposed).</p>
          <div className="mt-4 space-y-2.5">
            {checklist.map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-white">
                    <span className={item.ready ? 'mr-2 text-[#10b981]' : 'mr-2 text-[#f59e0b]'}>
                      {item.ready ? '✓' : '●'}
                    </span>
                    {item.label}
                  </div>
                  {!item.ready && <div className="mt-0.5 pl-5 text-xs text-[#667085]">{item.hint}</div>}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                    item.ready ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
                  }`}
                >
                  {item.ready ? 'configured' : 'missing'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
