import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ticketCodeSchema } from '@/lib/validation';
import type { AspirationTrackingResult } from '@/types/database';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCode = searchParams.get('code') ?? '';
  const parsed = ticketCodeSchema.safeParse(rawCode);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Format kode tiket tidak valid.' },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Pelacak tiket belum terhubung ke database.' },
      { status: 503 },
    );
  }

  const { data, error } = await supabase.rpc('track_aspiration', {
    p_ticket_code: parsed.data,
  });

  if (error) {
    return NextResponse.json(
      { error: 'Gagal memeriksa status tiket. Coba lagi nanti.' },
      { status: 500 },
    );
  }

  const rows = (data ?? []) as AspirationTrackingResult[];
  if (rows.length === 0) {
    return NextResponse.json(
      {
        error: `Tiket ${parsed.data} tidak ditemukan. Periksa kembali penulisan kode tiket.`,
      },
      { status: 404 },
    );
  }

  return NextResponse.json({ ticket: rows[0] });
}
