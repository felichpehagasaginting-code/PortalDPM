import { AdminNav } from '@/components/admin/AdminNav';
import { AdminAuditClient } from '@/components/admin/AdminAuditClient';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { AuditLog } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage() {
  const session = await requireAdmin({ roles: ['superadmin', 'bk_viewer'] });
  const adminDb = createAdminSupabaseClient();

  let logs: AuditLog[] = [];
  if (adminDb) {
    const { data } = await adminDb
      .from('audit_logs')
      .select('*')
      .order('at', { ascending: false })
      .limit(300);
    logs = (data ?? []) as AuditLog[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="text-[clamp(2rem,4vw,3rem)]">Audit Log Permanen</h1>
        <p className="mt-2 max-w-[60ch] text-[var(--redam)]">
          Catatan baca-saja untuk pengawasan etik oleh Badan Kehormatan (Badan TI & PDD, PSDO,
          Kestari) dan Ketua Umum. Setiap perubahan dokumen, skor KPI, dan pembukaan brankas
          identitas pelapor tercatat di sini.
        </p>

        <AdminAuditClient logs={logs} />
      </main>
    </div>
  );
}
