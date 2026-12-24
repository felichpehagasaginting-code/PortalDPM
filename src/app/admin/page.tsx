import Link from 'next/link';
import { eq, inArray } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [session, { error }] = await Promise.all([requireAdmin(), searchParams]);
  const db = await getDb();

  let counts = {
    regulations: 0,
    bills: 0,
    minutes: 0,
    pendingAspirations: 0,
    activeStudents: 0,
  };

  if (db) {
    const [regRows, billRows, minRows, aspRows, studRows] = await Promise.all([
      db.select({ id: schema.regulations.id }).from(schema.regulations),
      db.select({ id: schema.bills.id }).from(schema.bills),
      db.select({ id: schema.minutes.id }).from(schema.minutes),
      db
        .select({ id: schema.aspirations.id })
        .from(schema.aspirations)
        .where(inArray(schema.aspirations.status, ['diterima', 'diverifikasi'])),
      db
        .select({ nimHash: schema.activeStudents.nimHash })
        .from(schema.activeStudents)
        .where(eq(schema.activeStudents.isActive, true)),
    ]);

    counts = {
      regulations: regRows.length,
      bills: billRows.length,
      minutes: minRows.length,
      pendingAspirations: aspRows.length,
      activeStudents: studRows.length,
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
