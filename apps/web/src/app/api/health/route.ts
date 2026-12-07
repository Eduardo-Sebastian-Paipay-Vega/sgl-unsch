import { NextResponse } from 'next/server';

const RAW_API_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
const API_ORIGIN = RAW_API_URL.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');

export async function GET() {
  const checkedAt = new Date().toISOString();
  try {
    const res = await fetch(`${API_ORIGIN}/health/live`, { cache: 'no-store' });
    const apiOk = res.ok;
    return NextResponse.json(
      {
        status: apiOk ? 'ok' : 'degraded',
        timestamp: checkedAt,
        service: 'sgl-web',
        upstreamApi: apiOk ? 'up' : 'down'
      },
      { status: apiOk ? 200 : 503 }
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        timestamp: checkedAt,
        service: 'sgl-web',
        upstreamApi: 'unreachable'
      },
      { status: 503 }
    );
  }
}
