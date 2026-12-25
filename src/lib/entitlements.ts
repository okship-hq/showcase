import crypto from 'node:crypto';
import { desc, eq, or, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { creditBalances, creditTransactions, orders, subscriptions, user, webhookEvents } from '@/db/schema';
import type { NormalizedBillingEvent } from '@/lib/billing';

export interface UserEntitlement {
  hasAccess: boolean;
  plan: string;
  status: string;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

interface DevStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

interface DevCreditsStore {
  balances: Map<string, number>;
  tx: Map<string, Array<{ id: string; delta: number; reason: string; referenceId: string | null; createdAt: string }>>;
}

function creditsForEvent(event: NormalizedBillingEvent): number {
  if (event.kind !== 'order_paid' && event.kind !== 'subscription_upsert') return 0;
  const amount = Number(event.amountUsd ?? 0);
  return amount >= 100 ? 2000 : 500;
}

export async function getUserEntitlement(opts: {
  userId?: string | null;
  email?: string | null;
}): Promise<UserEntitlement> {
  if (!isDbConfigured() || (!opts.userId && !opts.email)) {
    return { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null };
  }
  const db = getDb();
  const conds = [
    opts.userId ? eq(subscriptions.userId, opts.userId) : undefined,
    opts.email ? eq(subscriptions.customerEmail, opts.email.toLowerCase()) : undefined
  ].filter(Boolean) as Array<ReturnType<typeof eq>>;

  const rows = await db
    .select()
    .from(subscriptions)
    .where(conds.length === 2 ? or(conds[0]!, conds[1]!) : conds[0]!)
    .orderBy(desc(subscriptions.updatedAt))
    .limit(1);

  const sub = rows[0];
  if (!sub) {
    let customerId: string | null = null;
    if (opts.userId) {
      const u = await db.select({ customerId: user.customerId }).from(user).where(eq(user.id, opts.userId)).limit(1);
      customerId = u[0]?.customerId ?? null;
    }
    return { hasAccess: false, plan: 'free', status: 'free', customerId, currentPeriodEnd: null };
  }

  const active = sub.status === 'active' || sub.status === 'trialing';
  return {
    hasAccess: active,
    plan: active ? sub.plan : 'free',
    status: sub.status,
    customerId: sub.externalCustomerId ?? null,
    currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null
  };
}

export async function syncBillingEventToDb(
  event: NormalizedBillingEvent
): Promise<{ persisted: boolean; duplicate: boolean; creditsGranted: number }> {
  if (event.kind === 'ignored') {
    return { persisted: false, duplicate: false, creditsGranted: 0 };
  }

  // Zero-DB dev/preview ledger so webhooks, idempotency, credits & admin orders work even before DATABASE_URL is set
  if (!isDbConfigured()) {
    const g = globalThis as unknown as { __okshipDevData?: DevStore; __okshipCreditsStore?: DevCreditsStore };
    const dev = (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
    const whKey = `${event.provider}:${event.eventId}`;
    if (dev.webhookIds.has(whKey)) {
      return { persisted: false, duplicate: true, creditsGranted: 0 };
    }
    dev.webhookIds.add(whKey);
    if (event.kind === 'order_paid' || event.kind === 'subscription_upsert') {
      dev.orders.unshift({
        id: `ord_${crypto.randomBytes(6).toString('hex')}`,
        customerEmail: event.customerEmail ?? null,
        provider: event.provider,
        amountUsd: event.amountUsd ?? '19.00',
        status: event.status ?? 'paid',
        createdAt: new Date().toISOString()
      });
    }
    const grant = creditsForEvent(event);
    let creditsGranted = 0;
    if (grant > 0 && event.userId) {
      const cs = (g.__okshipCreditsStore ??= { balances: new Map(), tx: new Map() });
      const cur = cs.balances.get(event.userId) ?? 25;
      cs.balances.set(event.userId, cur + grant);
      const list = cs.tx.get(event.userId) ?? [];
      list.unshift({
        id: `crx_${crypto.randomBytes(6).toString('hex')}`,
        delta: grant,
        reason: `${event.provider}.${event.kind}`,
        referenceId: event.eventId,
        createdAt: new Date().toISOString()
      });
      cs.tx.set(event.userId, list.slice(0, 50));
      creditsGranted = grant;
    }
    return { persisted: false, duplicate: false, creditsGranted };
  }

  const db = getDb();

  // Idempotency guard: ignore replayed provider events
  const inserted = await db
    .insert(webhookEvents)
    .values({ id: `${event.provider}:${event.eventId}`, provider: event.provider, eventType: event.eventType })
    .onConflictDoNothing({ target: webhookEvents.id })
    .returning({ id: webhookEvents.id });
  if (inserted.length === 0) {
    return { persisted: false, duplicate: true, creditsGranted: 0 };
  }

  let resolvedUserId = event.userId ?? null;
  const email = event.customerEmail?.toLowerCase() ?? null;
  if (!resolvedUserId && email) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (!resolvedUserId && event.customerId) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.customerId, event.customerId)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (resolvedUserId && event.customerId) {
    await db
      .update(user)
      .set({ customerId: event.customerId, updatedAt: new Date() })
      .where(eq(user.id, resolvedUserId));
  }

  if ((event.kind === 'subscription_upsert' || event.kind === 'subscription_cancel') && event.subscriptionId) {
    await db
      .insert(subscriptions)
      .values({
        id: `sub_${crypto.randomBytes(8).toString('hex')}`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalCustomerId: event.customerId ?? null,
        externalSubscriptionId: event.subscriptionId,
        priceId: event.priceId ?? null,
        plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
        status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
        cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
        currentPeriodEnd: event.currentPeriodEnd ?? null,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: subscriptions.externalSubscriptionId,
        set: {
          userId: resolvedUserId,
          customerEmail: email,
          externalCustomerId: event.customerId ?? null,
          priceId: event.priceId ?? null,
          plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
          status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
          cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
          currentPeriodEnd: event.currentPeriodEnd ?? null,
          updatedAt: new Date()
        }
      });
  }

  if (event.kind === 'order_paid' || (event.kind === 'subscription_upsert' && event.externalOrderId)) {
    await db
      .insert(orders)
      .values({
        id: `ord_${crypto.randomBytes(8).toString('hex')}`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalId: event.externalOrderId ?? event.eventId,
        amountUsd: event.amountUsd ?? '0.00',
        currency: event.currency ?? 'usd',
        status: event.status ?? 'paid',
        metadata: event.raw ?? {}
      })
      .onConflictDoNothing({ target: orders.externalId });
  }

  // Auto-grant AI credits atomically on paid order or active subscription (replay-safe via webhookEvents guard above)
  let creditsGranted = 0;
  const grant = creditsForEvent(event);
  if (resolvedUserId && grant > 0) {
    await db
      .insert(creditBalances)
      .values({
        userId: resolvedUserId,
        balance: 25 + grant,
        lifetimeGranted: 25 + grant,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: creditBalances.userId,
        set: {
          balance: sql`${creditBalances.balance} + ${grant}`,
          lifetimeGranted: sql`${creditBalances.lifetimeGranted} + ${grant}`,
          updatedAt: new Date()
        }
      });
    await db.insert(creditTransactions).values({
      id: `crx_${crypto.randomBytes(8).toString('hex')}`,
      userId: resolvedUserId,
      delta: grant,
      reason: `${event.provider}.${event.kind}`,
      referenceId: event.eventId
    });
    creditsGranted = grant;
  }

  return { persisted: true, duplicate: false, creditsGranted };
}
