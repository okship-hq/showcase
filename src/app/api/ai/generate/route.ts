import { NextRequest, NextResponse } from 'next/server';
import { streamAiCompletion } from '@/lib/ai';
import { getAuth } from '@/lib/auth';
import { deductCredits, grantCredits } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
  void userId;
  return NextResponse.json({
    enabled: true,
    model: process.env.AI_MODEL || (process.env.OPENROUTER_API_KEY ? 'openrouter/free' : 'gpt-4o-mini'),
    live: Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY)
  });
}

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const userId = session.user.id;
  const body = (await req.json().catch(() => ({}))) as { prompt?: string };
  const prompt = (body.prompt ?? '').trim();
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ error: 'Provide a prompt between 1 and 4000 characters.' }, { status: 400 });
  }
  const charged = await deductCredits(userId, 1, 'ai.generate');
  if (!charged.ok) {
    return NextResponse.json(
      { error: 'Out of AI credits. Upgrade or purchase a credit pack.', balance: charged.balance },
      { status: 402 }
    );
  }
  const remainingHeader: Record<string, string> = { 'x-credits-remaining': String(charged.balance) };
  try {
    const stream = await streamAiCompletion(prompt);
    return new Response(stream, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-cache',
        ...remainingHeader
      }
    });
  } catch (err) {
    await grantCredits(userId, 1, 'ai.generate.refund').catch(() => {});
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
