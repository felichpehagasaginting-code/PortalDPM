import { AdminNav } from '@/components/admin/AdminNav';
import { AdminAspirasiClient } from '@/components/admin/AdminAspirasiClient';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { AspirationRecord } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminAspirasiPage() {
  const session = await requireAdmin({ scope: 'aspirasi' });
  const adminDb = createAdminSupabaseClient();

  let items: Array<AspirationRecord & { signedAttachmentUrl: string | null }> = [];

  if (adminDb) {
    const { data } = await adminDb
      .from('aspirations')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    const rows = (data ?? []) as AspirationRecord[];
    items = await Promise.all(
      rows.map(async (row) => {
        if (!row.attachment_url) return { ...row, signedAttachmentUrl: null };
        const { data: signed } = await adminDb.storage
          .from('aspirations')
          .createSignedUrl(row.attachment_url, 600);
        return { ...row, signedAttachmentUrl: signed?.signedUrl ?? null };
      }),
    );
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Tiket Aspirasi</h1>
        <AdminAspirasiClient initialItems={items} />
      </main>
    </div>
  );
}
