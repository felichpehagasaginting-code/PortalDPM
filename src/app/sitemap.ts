import { desc } from 'drizzle-orm';
import type { MetadataRoute } from 'next';
import { getDb, schema } from '@/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || 'https://chronicles.dpmcwe.workers.dev';
  const staticRoutes = [
    '',
    '/profil',
    '/regulasi',
    '/regulasi/prolegmas',
    '/regulasi/risalah',
    '/rapor',
    '/riset',
    '/agenda',
    '/pemira',
    '/aspirasi',
    '/bantuan',
    '/studio',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  const db = await getDb();
  if (!db) return staticRoutes;

  try {
    const rows = await db
      .select({ id: schema.regulations.id, updatedAt: schema.regulations.updatedAt })
      .from(schema.regulations)
      .orderBy(desc(schema.regulations.enactedAt));

    const regRoutes = rows.map((r) => ({
      url: `${baseUrl}/regulasi/${r.id}`,
      lastModified: new Date(r.updatedAt),
    }));

    return [...staticRoutes, ...regRoutes];
  } catch {
    return staticRoutes;
  }
}
