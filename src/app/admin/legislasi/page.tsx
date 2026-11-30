import { AdminNav } from '@/components/admin/AdminNav';
import { AdminLegislasiClient } from '@/components/admin/AdminLegislasiClient';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { Bill, Consultation, Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminLegislasiPage() {
  const session = await requireAdmin({ scope: 'legislasi' });
  const adminDb = createAdminSupabaseClient();

  let bills: Bill[] = [];
  let consultations: Consultation[] = [];
  let regulations: Pick<Regulation, 'id' | 'doc_number' | 'title'>[] = [];

  if (adminDb) {
    const [bRes, cRes, rRes] = await Promise.all([
      adminDb.from('bills').select('*').order('sort_order', { ascending: true }),
      adminDb.from('consultations').select('*').order('created_at', { ascending: false }).limit(200),
      adminDb
        .from('regulations')
        .select('id, doc_number, title')
        .order('enacted_at', { ascending: false }),
    ]);
    bills = (bRes.data ?? []) as Bill[];
    consultations = (cRes.data ?? []) as Consultation[];
    regulations = (rRes.data ?? []) as Pick<Regulation, 'id' | 'doc_number' | 'title'>[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola PROLEGMAS, Uji Publik & DIM</h1>
        <AdminLegislasiClient
          initialBills={bills}
          consultations={consultations}
          regulations={regulations}
        />
      </main>
    </div>
  );
}
