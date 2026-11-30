import { AdminNav } from '@/components/admin/AdminNav';
import { AdminRegulasiClient } from '@/components/admin/AdminRegulasiClient';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { MinuteRecord, Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminRegulasiPage() {
  const session = await requireAdmin({ scope: 'jdih' });
  const adminDb = createAdminSupabaseClient();

  let regulations: Regulation[] = [];
  let minutes: MinuteRecord[] = [];

  if (adminDb) {
    const [regRes, minRes] = await Promise.all([
      adminDb.from('regulations').select('*').order('enacted_at', { ascending: false }),
      adminDb.from('minutes').select('*').order('meeting_date', { ascending: false }),
    ]);
    regulations = (regRes.data ?? []) as Regulation[];
    minutes = (minRes.data ?? []) as MinuteRecord[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Regulasi JDIH & Risalah</h1>
        <AdminRegulasiClient initialRegulations={regulations} initialMinutes={minutes} />
      </main>
    </div>
  );
}
