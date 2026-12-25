import crypto from 'node:crypto';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { creditBalances, creditTransactions } from '@/db/schema';

export const FREE_STARTER_CREDITS = 25;

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

const _g = globalThis as unknown as {
  __okshipCreditsStore?: {
    balances: Map<string, number>;
    tx: Map<string, CreditTransactionRecord[]>;
  };
};
const _store = (_g.__okshipCreditsStore ??= {
  balances: new Map<string, number>(),
  tx: new Map<string, CreditTransactionRecord[]>()
});
const memBalances = _store.balances;
const memTx = _store.tx;

function ensureMem(userId: string): number {
  if (!memBalances.has(userId)) {
    memBalances.set(userId, FREE_STARTER_CREDITS);
    memTx.set(userId, [
      {
        id: `crx_init_${crypto.randomBytes(4).toString('hex')}`,
        delta: FREE_STARTER_CREDITS,
        reason: 'starter.grant',
        referenceId: null,
        createdAt: new Date().toISOString()
      }
    ]);
  }
  return memBalances.get(userId)!;
}

export async function getCreditBalance(userId: string): Promise<{ balance: number; persisted: boolean }> {
  if (!isDbConfigured()) {
    return { balance: ensureMem(userId), persisted: false };
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, userId))
    .limit(1);
  if (rows[0]) {
    return { balance: rows[0].balance, persisted: true };
  }
  const inserted = await db
    .insert(creditBalances)
    .values({
      userId,
      balance: FREE_STARTER_CREDITS,
      lifetimeGranted: FREE_STARTER_CREDITS
    })
    .onConflictDoNothing({ target: creditBalances.userId })
    .returning();
  if (inserted[0]) {
    await db.insert(creditTransactions).values({
      id: `crx_${crypto.randomBytes(8).toString('hex')}`,
      userId,
      delta: FREE_STARTER_CREDITS,
      reason: 'starter.grant',
      referenceId: null
    });
    return { balance: inserted[0].balance, persisted: true };
  }
  const retry = await db.select().from(creditBalances).where(eq(creditBalances.userId, userId)).limit(1);
  return { balance: retry[0]?.balance ?? FREE_STARTER_CREDITS, persisted: true };
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string | null
): Promise<{ balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const next = ensureMem(userId) + safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: `crx_${crypto.randomBytes(6).toString('hex')}`,
      delta: safeAmount,
      reason,
      referenceId: referenceId ?? null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql`${creditBalances.balance} + ${safeAmount}`,
      lifetimeGranted: sql`${creditBalances.lifetimeGranted} + ${safeAmount}`,
      updatedAt: new Date()
    })
    .where(eq(creditBalances.userId, userId))
    .returning({ balance: creditBalances.balance });
  await db.insert(creditTransactions).values({
    id: `crx_${crypto.randomBytes(8).toString('hex')}`,
    userId,
    delta: safeAmount,
    reason,
    referenceId: referenceId ?? null
  });
  return { balance: updated[0]?.balance ?? safeAmount };
}

export async function deductCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: boolean; balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const cur = ensureMem(userId);
    if (cur < safeAmount) return { ok: false, balance: cur };
    const next = cur - safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: `crx_${crypto.randomBytes(6).toString('hex')}`,
      delta: -safeAmount,
      reason,
      referenceId: null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { ok: true, balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  // Atomic conditional decrement prevents race-condition double spend
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql`${creditBalances.balance} - ${safeAmount}`,
      updatedAt: new Date()
    })
    .where(and(eq(creditBalances.userId, userId), gte(creditBalances.balance, safeAmount)))
    .returning({ balance: creditBalances.balance });
  if (!updated[0]) {
    const cur = await getCreditBalance(userId);
    return { ok: false, balance: cur.balance };
  }
  await db.insert(creditTransactions).values({
    id: `crx_${crypto.randomBytes(8).toString('hex')}`,
    userId,
    delta: -safeAmount,
    reason,
    referenceId: null
  });
  return { ok: true, balance: updated[0].balance };
}

export async function listCreditTransactions(
  userId: string,
  limit = 15
): Promise<CreditTransactionRecord[]> {
  if (!isDbConfigured()) {
    ensureMem(userId);
    return (memTx.get(userId) ?? []).slice(0, limit);
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    delta: r.delta,
    reason: r.reason,
    referenceId: r.referenceId ?? null,
    createdAt: r.createdAt.toISOString()
  }));
}
