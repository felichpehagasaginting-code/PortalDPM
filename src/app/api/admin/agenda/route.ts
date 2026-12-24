import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapEvent, mapSelegtif } from '@/lib/mappers';
import type { EventCategory, SelegtifStatus } from '@/types/database';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kader' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    title?: string;
    category?: EventCategory;
    eventDate?: string;
    timeLabel?: string;
    location?: string;
    isPracticumFriendly?: boolean;
    description?: string;
  };

  if (!body.title?.trim() || !body.eventDate || !body.timeLabel?.trim() || !body.location?.trim()) {
    return NextResponse.json(
      { error: 'Judul, tanggal, jam, dan lokasi agenda wajib diisi.' },
      { status: 400 },
    );
  }

  const id = crypto.randomUUID();
  const row = {
    id,
    title: body.title.trim(),
    category: body.category ?? 'paripurna',
    eventDate: body.eventDate,
    timeLabel: body.timeLabel.trim(),
    location: body.location.trim(),
    isPracticumFriendly: Boolean(body.isPracticumFriendly),
    description: body.description?.trim() || null,
    createdAt: new Date().toISOString(),
  };

  await auth.db.insert(schema.events).values(row);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_event',
    tableName: 'events',
    rowId: id,
    metadata: { title: row.title, event_date: row.eventDate },
  });

  return NextResponse.json({ item: mapEvent(row) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kader' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as { id: string; status: SelegtifStatus };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: 'ID peserta dan status wajib diisi.' }, { status: 400 });
  }

  await auth.db
    .update(schema.selegtifRegistrations)
    .set({ status: body.status })
    .where(eq(schema.selegtifRegistrations.id, body.id));

  const rows = await auth.db
    .select()
    .from(schema.selegtifRegistrations)
    .where(eq(schema.selegtifRegistrations.id, body.id))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Peserta tidak ditemukan.' }, { status: 404 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_selegtif_status',
    tableName: 'selegtif_registrations',
    rowId: body.id,
    metadata: { status: body.status },
  });

  const mapped = mapSelegtif(rows[0]);
  return NextResponse.json({
    item: {
      id: mapped.id,
      prodi: mapped.prodi,
      angkatan: mapped.angkatan,
      motivation: mapped.motivation,
      status: mapped.status,
      created_at: mapped.created_at,
    },
  });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kader' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID agenda wajib diisi.' }, { status: 400 });
  }

  await auth.db.delete(schema.events).where(eq(schema.events.id, id));
  return NextResponse.json({ ok: true });
}
