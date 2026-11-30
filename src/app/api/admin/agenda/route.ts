import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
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

  const { data, error } = await auth.adminDb
    .from('events')
    .insert({
      title: body.title.trim(),
      category: body.category ?? 'paripurna',
      event_date: body.eventDate,
      time_label: body.timeLabel.trim(),
      location: body.location.trim(),
      is_practicum_friendly: Boolean(body.isPracticumFriendly),
      description: body.description?.trim() || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal menyimpan agenda.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_event',
    tableName: 'events',
    rowId: data.id,
    metadata: { title: data.title, event_date: data.event_date },
  });

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kader' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as { id: string; status: SelegtifStatus };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: 'ID peserta dan status wajib diisi.' }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from('selegtif_registrations')
    .update({ status: body.status })
    .eq('id', body.id)
    .select('id, prodi, angkatan, motivation, status, created_at')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui status peserta.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_selegtif_status',
    tableName: 'selegtif_registrations',
    rowId: body.id,
    metadata: { status: body.status },
  });

  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kader' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID agenda wajib diisi.' }, { status: 400 });
  }

  const { error } = await auth.adminDb.from('events').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus agenda.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
