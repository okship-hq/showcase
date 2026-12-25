import { NextRequest, NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER, normalizeWebhookEvent, verifyWebhookSignature } from '@/lib/billing';
import { syncBillingEventToDb } from '@/lib/entitlements';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const check = verifyWebhookSignature({
    rawBody,
    headers: req.headers,
    provider: ACTIVE_BILLING_PROVIDER
  });
  if (!check.valid) {
    const status = check.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: check.reason ?? 'Unauthorized' }, { status });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const event = normalizeWebhookEvent(ACTIVE_BILLING_PROVIDER, payload);
  const synced = await syncBillingEventToDb(event);

  return NextResponse.json({
    received: true,
    provider: ACTIVE_BILLING_PROVIDER,
    event_type: event.eventType,
    kind: event.kind,
    persisted: synced.persisted,
    duplicate: synced.duplicate,
    credits_granted: synced.creditsGranted
  });
}
