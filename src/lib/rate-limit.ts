import { getD1Binding } from '@/db';
import { sha256Hex } from '@/lib/password';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string;
}

export function getClientIp(headers: Headers): string {
  const cfIp = headers.get('cf-connecting-ip')?.trim();
  if (cfIp) {
    return cfIp;
  }
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export async function checkRateLimit(
  route: string,
  ip: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const nowMs = Date.now();
  const fallbackReset = new Date(nowMs + windowSeconds * 1000).toISOString();

  const d1 = await getD1Binding();
  if (!d1) {
    return { allowed: true, remaining: maxRequests, resetAt: fallbackReset };
  }

  try {
    const ipHash = (await sha256Hex(ip)).slice(0, 24);
    const key = `${route}:${ipHash}`;
    const nowIso = new Date(nowMs).toISOString();

    const row = await d1
      .prepare(
        `INSERT INTO rate_limits (key, count, reset_at)
         VALUES (?1, 1, ?2)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
           reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
         RETURNING count, reset_at`,
      )
      .bind(key, fallbackReset, nowIso)
      .first<{ count: number; reset_at: string }>();

    if (!row) {
      return { allowed: true, remaining: maxRequests, resetAt: fallbackReset };
    }
    const count = Number(row.count ?? 1);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt: row.reset_at,
    };
  } catch {
    return { allowed: true, remaining: maxRequests, resetAt: fallbackReset };
  }
}
