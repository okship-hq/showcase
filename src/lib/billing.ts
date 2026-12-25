import crypto from 'node:crypto';

export type BillingProvider = 'stripe' | 'lemonsqueezy' | 'paddle' | 'creem';

export const ACTIVE_BILLING_PROVIDER: BillingProvider = 'lemonsqueezy';

export interface CheckoutInput {
  priceId?: string;
  mode?: 'subscription' | 'payment';
  userId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface NormalizedBillingEvent {
  eventId: string;
  eventType: string;
  provider: BillingProvider;
  kind: 'subscription_upsert' | 'subscription_cancel' | 'order_paid' | 'ignored';
  userId?: string;
  customerEmail?: string;
  customerId?: string;
  subscriptionId?: string;
  priceId?: string;
  plan?: string;
  status?: string;
  amountUsd?: string;
  currency?: string;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  externalOrderId?: string;
  raw?: Record<string, unknown>;
}

export async function createCheckoutUrl(input: CheckoutInput): Promise<{ url: string; provider: BillingProvider }> {
  if (ACTIVE_BILLING_PROVIDER === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const priceId = input.priceId ?? process.env.STRIPE_PRICE_ID ?? '';
    if (!priceId) throw new Error('STRIPE_PRICE_ID is not configured.');
    const mode = input.mode ?? 'subscription';
    const body = new URLSearchParams({
      mode,
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      success_url: input.successUrl,
      cancel_url: input.cancelUrl
    });
    if (input.customerEmail) body.set('customer_email', input.customerEmail);
    if (input.userId) {
      body.set('client_reference_id', input.userId);
      body.set('metadata[userId]', input.userId);
      if (mode === 'subscription') {
        body.set('subscription_data[metadata][userId]', input.userId);
      }
    }
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(`Stripe checkout failed: HTTP ${res.status}`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe response missing checkout URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'lemonsqueezy') {
    const key = process.env.LEMONSQUEEZY_API_KEY;
    if (!key) throw new Error('LEMONSQUEEZY_API_KEY is not configured.');
    const storeId = process.env.LEMONSQUEEZY_STORE_ID ?? '';
    if (!storeId) throw new Error('LEMONSQUEEZY_STORE_ID is not configured.');
    const variantId = input.priceId ?? process.env.LEMONSQUEEZY_VARIANT_ID ?? '';
    if (!variantId) throw new Error('LEMONSQUEEZY_VARIANT_ID is not configured.');
    const res = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        accept: 'application/vnd.api+json',
        'content-type': 'application/vnd.api+json'
      },
      body: JSON.stringify({
        data: {
          type: 'checkouts',
          attributes: {
            product_options: { redirect_url: input.successUrl },
            checkout_data: {
              ...(input.customerEmail ? { email: input.customerEmail } : {}),
              ...(input.userId ? { custom: { user_id: input.userId, mode: input.mode ?? 'subscription' } } : {})
            }
          },
          relationships: {
            store: { data: { type: 'stores', id: String(storeId) } },
            variant: { data: { type: 'variants', id: String(variantId) } }
          }
        }
      })
    });
    if (!res.ok) throw new Error(`Lemon Squeezy checkout failed: HTTP ${res.status}`);
    const data = (await res.json()) as { data?: { attributes?: { url?: string } } };
    const url = data.data?.attributes?.url;
    if (!url) throw new Error('Lemon Squeezy response missing checkout URL.');
    return { url, provider: 'lemonsqueezy' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const priceId = input.priceId ?? process.env.PADDLE_PRICE_ID ?? '';
    if (!priceId) throw new Error('PADDLE_PRICE_ID is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(`${base}/transactions`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        custom_data: input.userId ? { userId: input.userId } : undefined,
        checkout: { url: input.successUrl }
      })
    });
    if (!res.ok) throw new Error(`Paddle transaction failed: HTTP ${res.status}`);
    const data = (await res.json()) as { data?: { checkout?: { url?: string } } };
    if (!data.data?.checkout?.url) throw new Error('Paddle response missing checkout URL.');
    return { url: data.data.checkout.url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const productId = input.priceId ?? process.env.CREEM_PRODUCT_ID ?? '';
  if (!productId) throw new Error('CREEM_PRODUCT_ID is not configured.');
  const res = await fetch('https://api.creem.io/v1/checkouts', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      product_id: productId,
      success_url: input.successUrl,
      metadata: input.userId ? { userId: input.userId } : undefined,
      customer: input.customerEmail ? { email: input.customerEmail } : undefined
    })
  });
  if (!res.ok) throw new Error(`Creem checkout failed: HTTP ${res.status}`);
  const data = (await res.json()) as { checkout_url?: string };
  if (!data.checkout_url) throw new Error('Creem response missing checkout_url.');
  return { url: data.checkout_url, provider: 'creem' };
}

export async function createBillingPortalUrl(opts: {
  customerId: string;
  returnUrl: string;
  provider?: BillingProvider;
}): Promise<{ url: string; provider: BillingProvider }> {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  if (active === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const body = new URLSearchParams({
      customer: opts.customerId,
      return_url: opts.returnUrl
    });
    const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(`Stripe billing portal failed: HTTP ${res.status}`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe portal response missing URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (active === 'lemonsqueezy') {
    const key = process.env.LEMONSQUEEZY_API_KEY;
    if (!key) throw new Error('LEMONSQUEEZY_API_KEY is not configured.');
    const res = await fetch(
      `https://api.lemonsqueezy.com/v1/customers/${encodeURIComponent(opts.customerId)}`,
      {
        method: 'GET',
        headers: {
          authorization: `Bearer ${key}`,
          accept: 'application/vnd.api+json'
        }
      }
    );
    if (!res.ok) throw new Error(`Lemon Squeezy portal lookup failed: HTTP ${res.status}`);
    const data = (await res.json()) as { data?: { attributes?: { urls?: { customer_portal?: string } } } };
    const url = data.data?.attributes?.urls?.customer_portal;
    if (!url) throw new Error('Lemon Squeezy portal response missing customer_portal URL.');
    return { url, provider: 'lemonsqueezy' };
  }

  if (active === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(`${base}/customers/${encodeURIComponent(opts.customerId)}/portal-sessions`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({})
    });
    if (!res.ok) throw new Error(`Paddle portal failed: HTTP ${res.status}`);
    const data = (await res.json()) as { data?: { urls?: { general?: { overview?: string } } } };
    const url = data.data?.urls?.general?.overview;
    if (!url) throw new Error('Paddle portal response missing URL.');
    return { url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const res = await fetch('https://api.creem.io/v1/customers/billing', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ customer_id: opts.customerId })
  });
  if (!res.ok) throw new Error(`Creem portal failed: HTTP ${res.status}`);
  const data = (await res.json()) as { customer_portal_link?: string };
  if (!data.customer_portal_link) throw new Error('Creem portal response missing URL.');
  return { url: data.customer_portal_link, provider: 'creem' };
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function verifyWebhookSignature(opts: {
  rawBody: string;
  headers: Headers;
  provider?: BillingProvider;
}): { valid: boolean; reason?: string } {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  const nowSec = Math.floor(Date.now() / 1000);

  if (active === 'stripe') {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'STRIPE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('stripe-signature') ?? '';
    const parts = Object.fromEntries(header.split(',').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.t || !parts.v1) return { valid: false, reason: 'Malformed stripe-signature header' };
    if (Math.abs(nowSec - Number(parts.t)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(`${parts.t}.${opts.rawBody}`).digest('hex');
    return safeEqualHex(parts.v1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Stripe signature' };
  }

  if (active === 'lemonsqueezy') {
    const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'LEMONSQUEEZY_WEBHOOK_SECRET not configured' };
    const sig = opts.headers.get('x-signature') ?? '';
    if (!sig) return { valid: false, reason: 'Missing x-signature header' };
    const expected = crypto.createHmac('sha256', secret).update(opts.rawBody).digest('hex');
    return safeEqualHex(sig, expected) ? { valid: true } : { valid: false, reason: 'Invalid Lemon Squeezy signature' };
  }

  if (active === 'paddle') {
    const secret = process.env.PADDLE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'PADDLE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('paddle-signature') ?? '';
    const parts = Object.fromEntries(header.split(';').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.ts || !parts.h1) return { valid: false, reason: 'Malformed paddle-signature header' };
    if (Math.abs(nowSec - Number(parts.ts)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(`${parts.ts}:${opts.rawBody}`).digest('hex');
    return safeEqualHex(parts.h1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Paddle signature' };
  }

  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return { valid: false, reason: 'CREEM_WEBHOOK_SECRET not configured' };
  const sig = opts.headers.get('creem-signature') ?? '';
  if (!sig) return { valid: false, reason: 'Missing creem-signature header' };
  const expected = crypto.createHmac('sha256', secret).update(opts.rawBody).digest('hex');
  return safeEqualHex(sig, expected) ? { valid: true } : { valid: false, reason: 'Invalid Creem signature' };
}

export function normalizeWebhookEvent(
  provider: BillingProvider,
  payload: Record<string, unknown>
): NormalizedBillingEvent {
  const metaTop = (payload.meta as Record<string, unknown> | undefined) ?? {};
  const eventId = String(payload.id ?? payload.event_id ?? metaTop.webhook_id ?? crypto.randomUUID());
  const eventType = String(payload.type ?? payload.event_type ?? payload.eventType ?? metaTop.event_name ?? 'unknown');

  if (provider === 'stripe') {
    const obj = ((payload.data as { object?: Record<string, unknown> } | undefined)?.object ?? {}) as Record<string, unknown>;
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const userId = (obj.client_reference_id as string | undefined) ?? (meta.userId as string | undefined);
    const customerEmail =
      (obj.customer_email as string | undefined) ??
      ((obj.customer_details as { email?: string } | undefined)?.email);
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;

    if (eventType === 'checkout.session.completed') {
      const subId = typeof obj.subscription === 'string' ? obj.subscription : undefined;
      const amountTotal = typeof obj.amount_total === 'number' ? (obj.amount_total / 100).toFixed(2) : undefined;
      return {
        eventId,
        eventType,
        provider,
        kind: subId ? 'subscription_upsert' : 'order_paid',
        userId,
        customerEmail,
        customerId,
        subscriptionId: subId,
        plan: 'pro',
        status: 'active',
        amountUsd: amountTotal ?? '0.00',
        currency: String(obj.currency ?? 'usd'),
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.created' || eventType === 'customer.subscription.updated') {
      const periodEndSec = typeof obj.current_period_end === 'number' ? obj.current_period_end : undefined;
      const items = (obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined)?.data ?? [];
      const status = String(obj.status ?? 'active');
      return {
        eventId,
        eventType,
        provider,
        kind: status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        priceId: items[0]?.price?.id,
        plan: status === 'canceled' ? 'free' : 'pro',
        status,
        cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
        currentPeriodEnd: periodEndSec ? new Date(periodEndSec * 1000) : null,
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.deleted') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }

    if (eventType === 'invoice.paid') {
      const amountPaid = typeof obj.amount_paid === 'number' ? (obj.amount_paid / 100).toFixed(2) : '0.00';
      return {
        eventId,
        eventType,
        provider,
        kind: 'order_paid',
        customerEmail: typeof obj.customer_email === 'string' ? obj.customer_email : undefined,
        customerId,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : undefined,
        amountUsd: amountPaid,
        currency: String(obj.currency ?? 'usd'),
        status: 'paid',
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }
  }

  if (provider === 'lemonsqueezy') {
    const data = (payload.data as Record<string, unknown> | undefined) ?? {};
    const attrs = (data.attributes as Record<string, unknown> | undefined) ?? {};
    const custom = (metaTop.custom_data as Record<string, unknown> | undefined) ?? {};
    const userId =
      typeof custom.user_id === 'string'
        ? custom.user_id
        : typeof custom.userId === 'string'
          ? custom.userId
          : undefined;
    const customerEmail = typeof attrs.user_email === 'string' ? attrs.user_email : undefined;
    const customerId = attrs.customer_id != null ? String(attrs.customer_id) : undefined;
    const recId = data.id != null ? String(data.id) : undefined;
    const rawStatus = String(attrs.status ?? 'active');
    const renewsAt = typeof attrs.renews_at === 'string' ? new Date(attrs.renews_at) : null;

    if (
      eventType === 'subscription_created' ||
      eventType === 'subscription_updated' ||
      eventType === 'subscription_resumed'
    ) {
      const cancelled = rawStatus === 'cancelled' || rawStatus === 'expired';
      return {
        eventId,
        eventType,
        provider,
        kind: cancelled ? 'subscription_cancel' : 'subscription_upsert',
        userId,
        customerEmail,
        customerId,
        subscriptionId: recId,
        priceId: attrs.variant_id != null ? String(attrs.variant_id) : undefined,
        plan: cancelled ? 'free' : 'pro',
        status: cancelled ? 'canceled' : rawStatus,
        currentPeriodEnd: renewsAt,
        raw: attrs
      };
    }

    if (eventType === 'subscription_cancelled' || eventType === 'subscription_expired') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        userId,
        customerEmail,
        customerId,
        subscriptionId: recId,
        plan: 'free',
        status: 'canceled',
        raw: attrs
      };
    }

    if (eventType === 'order_created') {
      const totalCents = typeof attrs.total === 'number' ? attrs.total : 0;
      return {
        eventId,
        eventType,
        provider,
        kind: 'order_paid',
        userId,
        customerEmail,
        customerId,
        amountUsd: (totalCents / 100).toFixed(2),
        currency: String(attrs.currency ?? 'usd').toLowerCase(),
        status: 'paid',
        externalOrderId: recId ?? eventId,
        raw: attrs
      };
    }
  }

  if (provider === 'paddle') {
    const data = (payload.data as Record<string, unknown> | undefined) ?? {};
    const custom = (data.custom_data as Record<string, unknown> | undefined) ?? {};
    const subId = typeof data.id === 'string' && eventType.startsWith('subscription.') ? data.id : undefined;
    if (eventType === 'subscription.activated' || eventType === 'subscription.updated') {
      return {
        eventId,
        eventType,
        provider,
        kind: data.status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId: typeof custom.userId === 'string' ? custom.userId : undefined,
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: data.status === 'canceled' ? 'free' : 'pro',
        status: String(data.status ?? 'active'),
        raw: data
      };
    }
    if (eventType === 'subscription.canceled') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: 'free',
        status: 'canceled',
        raw: data
      };
    }
  }

  if (provider === 'creem') {
    const obj = (payload.object as Record<string, unknown> | undefined) ?? {};
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const customer = (obj.customer as { id?: string; email?: string } | undefined) ?? {};
    if (eventType === 'checkout.completed' || eventType === 'subscription.active') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_upsert',
        userId: typeof meta.userId === 'string' ? meta.userId : undefined,
        customerId: customer.id,
        customerEmail: customer.email,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'pro',
        status: 'active',
        raw: obj
      };
    }
    if (eventType === 'subscription.canceled' || eventType === 'subscription.expired') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: customer.id,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }
  }

  return { eventId, eventType, provider, kind: 'ignored' };
}
