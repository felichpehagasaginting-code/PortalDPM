import { logServerError } from '@/lib/logger';

export interface TurnstileCheckResult {
  ok: boolean;
  enforced: boolean;
  error?: string;
}

export function isTurnstileEnforced(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

/**
 * Verifies a Cloudflare Turnstile response token server-side.
 * Gracefully bypasses verification when TURNSTILE_SECRET_KEY is not configured
 * (local dev and Playwright CI tests).
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string,
): Promise<TurnstileCheckResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true, enforced: false };
  }

  const trimmed = token?.trim() ?? '';
  if (!trimmed) {
    return {
      ok: false,
      enforced: true,
      error: 'Selesaikan verifikasi keamanan anti-bot terlebih dahulu, lalu kirim ulang.',
    };
  }

  try {
    const body = new URLSearchParams();
    body.set('secret', secret);
    body.set('response', trimmed);
    if (remoteIp) {
      body.set('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      logServerError('turnstile:siteverify', new Error(`HTTP ${res.status}`));
      return {
        ok: false,
        enforced: true,
        error: 'Layanan verifikasi anti-bot sedang sibuk. Coba kirim ulang beberapa saat lagi.',
      };
    }

    const payload = (await res.json()) as { success?: boolean };
    if (!payload.success) {
      return {
        ok: false,
        enforced: true,
        error: 'Verifikasi keamanan kedaluwarsa atau gagal. Muat ulang verifikasi lalu coba lagi.',
      };
    }

    return { ok: true, enforced: true };
  } catch (err) {
    logServerError('turnstile:siteverify', err);
    return {
      ok: false,
      enforced: true,
      error: 'Gagal menghubungi verifikasi anti-bot. Periksa jaringan lalu coba lagi.',
    };
  }
}
