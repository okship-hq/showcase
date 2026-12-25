import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json({ status: 'ok', service: 'okship-showcase', ts: new Date().toISOString() });
}
