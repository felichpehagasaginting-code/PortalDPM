export interface AdminFetchResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

/**
 * Wraps admin API calls so network dropouts and expired 7-day sessions (401)
 * show clear recovery guidance without losing unsaved form inputs.
 */
export async function adminFetch<T extends { error?: string }>(
  url: string,
  init?: RequestInit,
): Promise<AdminFetchResult<T>> {
  try {
    const res = await fetch(url, init);
    const data = (await res.json().catch(() => ({}))) as T;

    if (res.status === 401) {
      return {
        ok: false,
        status: 401,
        data,
        error:
          'Sesi admin habis. Buka /admin/login di tab baru untuk masuk ulang agar isian di halaman ini tidak hilang.',
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data,
        error: data.error ?? 'Permintaan gagal diproses. Periksa kembali isian kamu.',
      };
    }

    return { ok: true, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Koneksi terputus saat menghubungi server. Periksa jaringan lalu coba lagi.',
    };
  }
}
