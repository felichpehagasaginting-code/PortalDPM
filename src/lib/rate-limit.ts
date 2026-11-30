import crypto from 'node:crypto';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string;
}

export function getClientIp(headers: Headers): string {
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
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      allowed: true,
      remaining: maxRequests,
      resetAt: new Date(Date.now() + windowSeconds * 1000).toISOString(),
    };
  }

  const ipHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24);
  const key = `${route}:${ipHash}`;

  const { data, error } = await admin.rpc('consume_rate_limit', {
    p_key: key,
    p_max: maxRequests,
    p_window_seconds: windowSeconds,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return {
      allowed: true,
      remaining: maxRequests,
      resetAt: new Date(Date.now() + windowSeconds * 1000).toISOString(),
    };
  }

  const row = data[0] as { allowed: boolean; remaining: number; reset_at: string };
  return {
    allowed: Boolean(row.allowed),
    remaining: Number(row.remaining ?? 0),
    resetAt: row.reset_at,
  };
}
