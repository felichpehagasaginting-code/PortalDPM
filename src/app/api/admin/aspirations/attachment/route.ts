import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';

export async function GET(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ error: 'ID lampiran wajib diisi.' }, { status: 400 });
  }

  const rows = await auth.db
    .select()
    .from(schema.aspirationAttachments)
    .where(eq(schema.aspirationAttachments.aspirationId, id))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Lampiran tidak ditemukan.' }, { status: 404 });
  }

  const attachment = rows[0];
  return new NextResponse(new Uint8Array(attachment.bytes), {
    status: 200,
    headers: {
      'Content-Type': attachment.mimeType,
      'Content-Length': String(attachment.sizeBytes),
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
