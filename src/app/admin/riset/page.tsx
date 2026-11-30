import { AdminNav } from '@/components/admin/AdminNav';
import { AdminRisetClient } from '@/components/admin/AdminRisetClient';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { PolicyBrief, SkmaWave } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminRisetPage() {
  const session = await requireAdmin({ scope: 'aspirasi' });
  const adminDb = createAdminSupabaseClient();

  let waves: SkmaWave[] = [];
  let briefs: PolicyBrief[] = [];

  if (adminDb) {
    const [wRes, bRes] = await Promise.all([
      adminDb.from('skma_waves').select('*').order('wave_number', { ascending: true }),
      adminDb.from('policy_briefs').select('*').order('published_at', { ascending: false }),
    ]);
    waves = (wRes.data ?? []) as SkmaWave[];
    briefs = (bRes.data ?? []) as PolicyBrief[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Riset SKMA & Policy Brief</h1>
        <AdminRisetClient initialWaves={waves} initialBriefs={briefs} />
      </main>
    </div>
  );
}
