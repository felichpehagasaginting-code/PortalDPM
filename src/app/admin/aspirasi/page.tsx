import { desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminAspirasiClient } from '@/components/admin/AdminAspirasiClient';
import { requireAdmin } from '@/lib/auth';
import { mapAspiration } from '@/lib/mappers';
import type { AspirationRecord } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminAspirasiPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const [session, { filter }, db] = await Promise.all([
    requireAdmin({ scope: 'aspirasi' }),
    searchParams,
    getDb(),
  ]);

  let items: Array<AspirationRecord & { signedAttachmentUrl: string | null }> = [];

  if (db) {
    const rows = await db
      .select()
      .from(schema.aspirations)
      .orderBy(desc(schema.aspirations.createdAt))
      .limit(100);

    items = rows.map((raw) => {
      const row = mapAspiration(raw);
      return {
        ...row,
        signedAttachmentUrl: row.attachment_url,
      };
    });
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Tiket Aspirasi</h1>
        <AdminAspirasiClient
          initialItems={items}
          initialFilter={filter === 'urgent' ? 'urgent' : 'all'}
        />
      </main>
    </div>
  );
}
