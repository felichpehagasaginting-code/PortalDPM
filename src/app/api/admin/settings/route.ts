import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { DEFAULT_LEADERSHIP_PRIVATE, DEFAULT_PORTAL_META } from '@/lib/data';
import { optionalHttpsDocumentUrlSchema } from '@/lib/validation-url';
import type { LeadershipPrivateMeta, PortalMeta } from '@/types/database';

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const existingRows = await auth.db
    .select({ valueJson: schema.siteSettings.valueJson })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, 'portal_meta'))
    .limit(1);

  let currentMeta: PortalMeta = DEFAULT_PORTAL_META;
  if (existingRows.length > 0) {
    try {
      currentMeta = {
        ...DEFAULT_PORTAL_META,
        ...(JSON.parse(existingRows[0].valueJson) as Partial<PortalMeta>),
      };
    } catch {
      currentMeta = DEFAULT_PORTAL_META;
    }
  }

  const contentType = request.headers.get('content-type') ?? '';
  const nowIso = new Date().toISOString();

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const action = String(formData.get('action') ?? 'set_photo_url');

    if (action === 'remove_photo') {
      const nextMeta: PortalMeta = {
        ...currentMeta,
        profil_photo_url: null,
        profil_photo_caption: null,
      };
      await auth.db
        .insert(schema.siteSettings)
        .values({ key: 'portal_meta', valueJson: JSON.stringify(nextMeta), updatedAt: nowIso })
        .onConflictDoUpdate({
          target: schema.siteSettings.key,
          set: { valueJson: JSON.stringify(nextMeta), updatedAt: nowIso },
        });

      await auth.writeAuditLog({
        actorId: auth.session.userId,
        role: auth.session.profile.role,
        action: 'remove_profil_photo',
        tableName: 'site_settings',
        rowId: 'portal_meta',
      });
      return NextResponse.json({ meta: nextMeta });
    }

    const photoUrlRaw = String(formData.get('photoUrl') ?? '').trim();
    const caption = String(formData.get('caption') ?? '').trim();
    const parsedUrl = optionalHttpsDocumentUrlSchema.safeParse(photoUrlRaw);
    if (!parsedUrl.success || !parsedUrl.data) {
      return NextResponse.json(
        { error: 'Tempel tautan foto https:// yang valid (tanpa R2).' },
        { status: 400 },
      );
    }

    const nextMeta: PortalMeta = {
      ...currentMeta,
      profil_photo_url: parsedUrl.data,
      profil_photo_caption: caption || currentMeta.profil_photo_caption,
    };

    await auth.db
      .insert(schema.siteSettings)
      .values({ key: 'portal_meta', valueJson: JSON.stringify(nextMeta), updatedAt: nowIso })
      .onConflictDoUpdate({
        target: schema.siteSettings.key,
        set: { valueJson: JSON.stringify(nextMeta), updatedAt: nowIso },
      });

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'update_profil_photo',
      tableName: 'site_settings',
      rowId: 'portal_meta',
      metadata: { caption: nextMeta.profil_photo_caption },
    });

    return NextResponse.json({ meta: nextMeta });
  }

  const body = (await request.json()) as Partial<PortalMeta> & {
    waketum1_nim?: string;
    waketum2_nim?: string;
  };
  const nextMeta: PortalMeta = {
    ...currentMeta,
    periode: body.periode?.trim() || currentMeta.periode,
    waketum1_name: body.waketum1_name?.trim() || currentMeta.waketum1_name,
    waketum1_angkatan: body.waketum1_angkatan?.trim() || currentMeta.waketum1_angkatan,
    waketum1_prodi: body.waketum1_prodi?.trim() || currentMeta.waketum1_prodi,
    waketum2_name: body.waketum2_name?.trim() || currentMeta.waketum2_name,
    waketum2_angkatan: body.waketum2_angkatan?.trim() || currentMeta.waketum2_angkatan,
    waketum2_prodi: body.waketum2_prodi?.trim() || currentMeta.waketum2_prodi,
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

  await auth.db
    .insert(schema.siteSettings)
    .values({ key: 'portal_meta', valueJson: JSON.stringify(nextMeta), updatedAt: nowIso })
    .onConflictDoUpdate({
      target: schema.siteSettings.key,
      set: { valueJson: JSON.stringify(nextMeta), updatedAt: nowIso },
    });

  let nextPrivateMeta: LeadershipPrivateMeta | undefined;
  if (typeof body.waketum1_nim === 'string' || typeof body.waketum2_nim === 'string') {
    const privRows = await auth.db
      .select({ valueJson: schema.siteSettings.valueJson })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, 'leadership_private'))
      .limit(1);

    let currentPriv: LeadershipPrivateMeta = DEFAULT_LEADERSHIP_PRIVATE;
    if (privRows.length > 0) {
      try {
        currentPriv = {
          ...DEFAULT_LEADERSHIP_PRIVATE,
          ...(JSON.parse(privRows[0].valueJson) as Partial<LeadershipPrivateMeta>),
        };
      } catch {
        currentPriv = DEFAULT_LEADERSHIP_PRIVATE;
      }
    }

    nextPrivateMeta = {
      waketum1_nim:
        typeof body.waketum1_nim === 'string'
          ? body.waketum1_nim.trim()
          : currentPriv.waketum1_nim,
      waketum2_nim:
        typeof body.waketum2_nim === 'string'
          ? body.waketum2_nim.trim()
          : currentPriv.waketum2_nim,
    };

    await auth.db
      .insert(schema.siteSettings)
      .values({
        key: 'leadership_private',
        valueJson: JSON.stringify(nextPrivateMeta),
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: schema.siteSettings.key,
        set: { valueJson: JSON.stringify(nextPrivateMeta), updatedAt: nowIso },
      });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_portal_meta',
    tableName: 'site_settings',
    rowId: 'portal_meta',
    metadata: {
      strict_nim_whitelist: nextMeta.strict_nim_whitelist,
      updated_private_nim: Boolean(nextPrivateMeta),
    },
  });

  return NextResponse.json({ meta: nextMeta, privateMeta: nextPrivateMeta });
}
