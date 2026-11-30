import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
import { DEFAULT_PORTAL_META } from '@/lib/data';
import { removeStorageObjectByUrl } from '@/lib/storage-cleanup';
import type { PortalMeta } from '@/types/database';

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const contentType = request.headers.get('content-type') ?? '';
  const { data: existingRow } = await auth.adminDb
    .from('site_settings')
    .select('value')
    .eq('key', 'portal_meta')
    .maybeSingle();

  const currentMeta: PortalMeta = {
    ...DEFAULT_PORTAL_META,
    ...((existingRow?.value as Partial<PortalMeta>) ?? {}),
  };

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const action = String(formData.get('action') ?? 'upload_photo');

    if (action === 'remove_photo') {
      await removeStorageObjectByUrl(auth.adminDb, 'profil', currentMeta.profil_photo_url);
      const nextMeta: PortalMeta = {
        ...currentMeta,
        profil_photo_url: null,
        profil_photo_caption: null,
      };
      await auth.adminDb
        .from('site_settings')
        .upsert({ key: 'portal_meta', value: nextMeta, updated_at: new Date().toISOString() });

      await auth.writeAuditLog({
        actorId: auth.session.userId,
        role: auth.session.profile.role,
        action: 'remove_profil_photo',
        tableName: 'site_settings',
        rowId: 'portal_meta',
      });
      return NextResponse.json({ meta: nextMeta });
    }

    const file = formData.get('photo');
    const caption = String(formData.get('caption') ?? '').trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Pilih file foto WebP, JPG, atau PNG.' }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran foto maksimal 2 MB.' }, { status: 400 });
    }
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type)) {
      return NextResponse.json(
        { error: 'Format foto harus WebP, JPG, atau PNG.' },
        { status: 400 },
      );
    }

    const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg';
    const path = `profil-dpm-${Date.now()}.${ext}`;
    const { error: upErr } = await auth.adminDb.storage
      .from('profil')
      .upload(path, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        upsert: true,
      });

    if (upErr) {
      return NextResponse.json({ error: 'Gagal mengunggah foto profil DPM.' }, { status: 500 });
    }

    await removeStorageObjectByUrl(auth.adminDb, 'profil', currentMeta.profil_photo_url);
    const publicUrl = auth.adminDb.storage.from('profil').getPublicUrl(path).data.publicUrl;
    const nextMeta: PortalMeta = {
      ...currentMeta,
      profil_photo_url: publicUrl,
      profil_photo_caption: caption || currentMeta.profil_photo_caption,
    };

    await auth.adminDb
      .from('site_settings')
      .upsert({ key: 'portal_meta', value: nextMeta, updated_at: new Date().toISOString() });

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'upload_profil_photo',
      tableName: 'site_settings',
      rowId: 'portal_meta',
      metadata: { caption: nextMeta.profil_photo_caption },
    });

    return NextResponse.json({ meta: nextMeta });
  }

  const body = (await request.json()) as Partial<PortalMeta>;
  const nextMeta: PortalMeta = {
    ...currentMeta,
    periode: body.periode?.trim() || currentMeta.periode,
    waketum1_name: body.waketum1_name?.trim() || currentMeta.waketum1_name,
    waketum1_angkatan: body.waketum1_angkatan?.trim() || currentMeta.waketum1_angkatan,
    waketum1_prodi: body.waketum1_prodi?.trim() || currentMeta.waketum1_prodi,
    strict_nim_whitelist:
      typeof body.strict_nim_whitelist === 'boolean'
        ? body.strict_nim_whitelist
        : currentMeta.strict_nim_whitelist,
    next_meeting_title:
      body.next_meeting_title === null
        ? null
        : (body.next_meeting_title?.trim() ?? currentMeta.next_meeting_title),
    next_meeting_date:
      body.next_meeting_date === null
        ? null
        : (body.next_meeting_date?.trim() ?? currentMeta.next_meeting_date),
  };

  const { error } = await auth.adminDb
    .from('site_settings')
    .upsert({ key: 'portal_meta', value: nextMeta, updated_at: new Date().toISOString() });

  if (error) {
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan portal.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_portal_meta',
    tableName: 'site_settings',
    rowId: 'portal_meta',
    metadata: nextMeta as unknown as Record<string, unknown>,
  });

  return NextResponse.json({ meta: nextMeta });
}
