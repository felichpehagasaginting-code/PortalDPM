import type { MetadataRoute } from 'next';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://parlemenaksara.vercel.app';
  const staticRoutes = [
    '',
    '/profil',
    '/regulasi',
    '/regulasi/prolegmas',
    '/regulasi/risalah',
    '/rapor',
    '/riset',
    '/agenda',
    '/aspirasi',
    '/bantuan',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  const supabase = await createServerSupabaseClient();
  if (!supabase) return staticRoutes;

  const { data } = await supabase
    .from('regulations')
    .select('id, updated_at')
    .order('enacted_at', { ascending: false });

  const regRoutes = ((data ?? []) as Array<{ id: string; updated_at: string }>).map((r) => ({
    url: `${baseUrl}/regulasi/${r.id}`,
    lastModified: new Date(r.updated_at),
  }));

  return [...staticRoutes, ...regRoutes];
}
