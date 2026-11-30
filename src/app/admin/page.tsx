import Link from 'next/link';
import { AdminNav } from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [session, { error }] = await Promise.all([requireAdmin(), searchParams]);
  const adminDb = createAdminSupabaseClient();

  let counts = {
    regulations: 0,
    bills: 0,
    minutes: 0,
    pendingAspirations: 0,
    activeStudents: 0,
  };

  if (adminDb) {
    const [regRes, billRes, minRes, aspRes, studRes] = await Promise.all([
      adminDb.from('regulations').select('id', { count: 'exact', head: true }),
      adminDb.from('bills').select('id', { count: 'exact', head: true }),
      adminDb.from('minutes').select('id', { count: 'exact', head: true }),
      adminDb
        .from('aspirations')
        .select('id', { count: 'exact', head: true })
        .in('status', ['diterima', 'diverifikasi']),
      adminDb
        .from('active_students')
        .select('nim_hash', { count: 'exact', head: true })
        .eq('is_active', true),
    ]);

    counts = {
      regulations: regRes.count ?? 0,
      bills: billRes.count ?? 0,
      minutes: minRes.count ?? 0,
      pendingAspirations: aspRes.count ?? 0,
      activeStudents: studRes.count ?? 0,
    };
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        {error === 'akses_ditolak' && (
          <div
            role="alert"
            className="mb-6 rounded-[12px] border border-[var(--gagal)] bg-[var(--lembar)] p-4 text-[var(--gagal)]"
          >
            Akun kamu tidak memiliki scope untuk membuka modul tersebut.
          </div>
        )}

        <h1 className="text-[clamp(2rem,4vw,3rem)]">Ringkasan operasional</h1>
        <p className="mt-2 max-w-[60ch] text-[var(--redam)]">
          Seluruh data di portal publik berasal langsung dari pengelolaan di panel ini dan setiap
          perubahan tercatat di audit log permanen.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Regulasi JDIH', value: counts.regulations, href: '/admin/regulasi' },
            { label: 'RUU PROLEGMAS', value: counts.bills, href: '/admin/legislasi' },
            { label: 'Risalah sidang', value: counts.minutes, href: '/admin/regulasi' },
            {
              label: 'Aspirasi perlu tindak lanjut',
              value: counts.pendingAspirations,
              href: '/admin/aspirasi',
            },
            { label: 'NIM aktif terdaftar', value: counts.activeStudents, href: '/admin/mahasiswa' },
          ].map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="card-flat block p-5 no-underline transition-colors duration-150 hover:border-[var(--pelepah)]"
            >
              <span className="text-[0.85rem] text-[var(--redam)]">{card.label}</span>
              <b className="disp tabular mt-2 block text-[2.2rem]">{card.value}</b>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
