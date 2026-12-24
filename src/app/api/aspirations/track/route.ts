import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { trackAspirationByCode } from '@/lib/queries/tickets';
import { ticketCodeSchema } from '@/lib/validation';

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

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Pelacak tiket belum terhubung ke database Cloudflare D1.' },
      { status: 503 },
    );
  }

  try {
    const ticket = await trackAspirationByCode(db, parsed.data);
    if (!ticket) {
      return NextResponse.json(
        {
          error: `Tiket ${parsed.data} tidak ditemukan. Periksa kembali penulisan kode tiket.`,
        },
        { status: 404 },
      );
    }
    return NextResponse.json({ ticket });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memeriksa status tiket. Coba lagi nanti.' },
      { status: 500 },
    );
  }
}
