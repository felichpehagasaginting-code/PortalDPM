import Link from 'next/link';
import { and, eq, inArray, isNull, lte } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/auth';
import { getPortalMeta } from '@/lib/data';

export const dynamic = 'force-dynamic';

function getUrgentSlaCutoffIso(): string {
  return new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [session, { error }, meta, db] = await Promise.all([
    requireAdmin(),
    searchParams,
    getPortalMeta(),
    getDb(),
  ]);

  let counts = {
    regulations: 0,
    bills: 0,
    minutes: 0,
    pendingAspirations: 0,
    urgentAspirations: 0,
    activeStudents: 0,
    activeSuperadmins: 0,
  };

  if (db) {
    const urgentThresholdIso = getUrgentSlaCutoffIso();
    const [regRows, billRows, minRows, aspRows, urgentRows, studRows, superRows] =
      await Promise.all([
        db.select({ id: schema.regulations.id }).from(schema.regulations),
        db.select({ id: schema.bills.id }).from(schema.bills),
        db.select({ id: schema.minutes.id }).from(schema.minutes),
        db
          .select({ id: schema.aspirations.id })
          .from(schema.aspirations)
          .where(inArray(schema.aspirations.status, ['diterima', 'diverifikasi'])),
        db
          .select({ id: schema.aspirations.id })
          .from(schema.aspirations)
          .where(
            and(
              isNull(schema.aspirations.firstResponseAt),
              lte(schema.aspirations.slaDeadlineAt, urgentThresholdIso),
            ),
          ),
        db
          .select({ nimHash: schema.activeStudents.nimHash })
          .from(schema.activeStudents)
          .where(eq(schema.activeStudents.isActive, true)),
        db
          .select({ userId: schema.adminProfiles.userId })
          .from(schema.adminProfiles)
          .where(
            and(
              eq(schema.adminProfiles.role, 'superadmin'),
              eq(schema.adminProfiles.isActive, true),
            ),
          ),
      ]);

    counts = {
      regulations: regRows.length,
      bills: billRows.length,
      minutes: minRows.length,
      pendingAspirations: aspRows.length,
      urgentAspirations: urgentRows.length,
      activeStudents: studRows.length,
      activeSuperadmins: superRows.length,
    };
  }

  const whitelistBlocksPublic = meta.strict_nim_whitelist && counts.activeStudents === 0;
  const lowBusFactor = counts.activeSuperadmins < 2;
  const hasUrgentSla = counts.urgentAspirations > 0;
  const isSuper = session.profile.role === 'superadmin';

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

        {/* Checklist kesiapan operasional */}
        <section
          aria-label="Kesiapan operasional portal"
          className="card-flat mt-8 space-y-3 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="disp text-[1.35rem]">Kesiapan operasional</h2>
            <Link href="/admin/akun" className="link-u text-[0.88rem]">
              Kelola akun &amp; ganti sandi
            </Link>
          </div>

          <ul className="list-none space-y-2.5 p-0 text-[0.92rem]">
            <li className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--garis)] pt-2.5">
              <span className={whitelistBlocksPublic ? 'font-semibold text-[var(--gagal)]' : ''}>
                {whitelistBlocksPublic
                  ? 'Mode whitelist NIM ketat aktif, tetapi daftar NIM masih 0 — mahasiswa belum bisa mengirim aspirasi/uji publik.'
                  : meta.strict_nim_whitelist
                    ? `Whitelist NIM ketat aktif (${counts.activeStudents} NIM aktif terdaftar).`
                    : 'Validasi NIM dalam mode format 9 digit terbuka.'}
              </span>
              {isSuper && (
                <Link href="/admin/mahasiswa" className="link-u text-[0.85rem]">
                  Atur NIM aktif
                </Link>
              )}
            </li>

            <li className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--garis)] pt-2.5">
              <span className={lowBusFactor ? 'font-semibold text-[var(--buah-teks)]' : ''}>
                {lowBusFactor
                  ? `Baru ada ${counts.activeSuperadmins} superadmin aktif — tambahkan minimal 2 admin cadangan lintas angkatan (mis. Wakil Ketua I & II).`
                  : `Admin cadangan aman (${counts.activeSuperadmins} superadmin aktif).`}
              </span>
              {isSuper && (
                <Link href="/admin/mahasiswa" className="link-u text-[0.85rem]">
                  Kelola superadmin
                </Link>
              )}
            </li>

            <li className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--garis)] pt-2.5">
              <span className={hasUrgentSla ? 'font-semibold text-[var(--gagal)]' : ''}>
                {hasUrgentSla
                  ? `${counts.urgentAspirations} tiket aspirasi mendekati atau melewati batas respon awal 48 jam.`
                  : 'Tidak ada tiket aspirasi yang mendekati batas SLA 48 jam.'}
              </span>
              {hasUrgentSla && (
                <Link href="/admin/aspirasi?filter=urgent" className="link-u text-[0.85rem]">
                  Buka tiket mendesak
                </Link>
              )}
            </li>
          </ul>
        </section>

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
