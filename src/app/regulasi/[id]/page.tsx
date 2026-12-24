import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { LevelGlyph } from '@/components/regulasi/LevelGlyph';
import { CopyVerificationLink } from '@/components/regulasi/CopyVerificationLink';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { mapRegulation } from '@/lib/mappers';
import { REGULATION_LEVEL_LABELS } from '@/lib/validation';
import type { Bill, Regulation, RegulationStatus } from '@/types/database';

export const dynamic = 'force-dynamic';

const STATUS_META: Record<RegulationStatus, { label: string; colorClass: string }> = {
  berlaku: { label: 'Berlaku', colorClass: 'text-[var(--lulus)]' },
  diubah: { label: 'Diubah', colorClass: 'text-[var(--buah-teks)]' },
  dicabut: { label: 'Dicabut', colorClass: 'text-[var(--gagal)]' },
};

async function getRegulationDetail(id: string) {
  const db = await getDb();
  if (!db) return null;

  const regRows = await db
    .select()
    .from(schema.regulations)
    .where(eq(schema.regulations.id, id))
    .limit(1);

  if (regRows.length === 0) return null;
  const regulation = mapRegulation(regRows[0]);

  const [supersedesRows, supersededByRows, sourceBillRows] = await Promise.all([
    regulation.supersedes_regulation_id
      ? db
          .select({
            id: schema.regulations.id,
            doc_number: schema.regulations.docNumber,
            title: schema.regulations.title,
            status: schema.regulations.status,
          })
          .from(schema.regulations)
          .where(eq(schema.regulations.id, regulation.supersedes_regulation_id))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: schema.regulations.id,
        doc_number: schema.regulations.docNumber,
        title: schema.regulations.title,
        status: schema.regulations.status,
      })
      .from(schema.regulations)
      .where(eq(schema.regulations.supersedesRegulationId, regulation.id))
      .limit(1),
    db
      .select({
        id: schema.bills.id,
        slug: schema.bills.slug,
        title: schema.bills.title,
        stage: schema.bills.stage,
      })
      .from(schema.bills)
      .where(eq(schema.bills.resultingRegulationId, regulation.id))
      .limit(1),
  ]);

  return {
    regulation,
    supersedes: supersedesRows[0]
      ? (supersedesRows[0] as Pick<Regulation, 'id' | 'doc_number' | 'title' | 'status'>)
      : null,
    supersededBy: supersededByRows[0]
      ? (supersededByRows[0] as Pick<Regulation, 'id' | 'doc_number' | 'title' | 'status'>)
      : null,
    sourceBill: sourceBillRows[0]
      ? (sourceBillRows[0] as Pick<Bill, 'id' | 'slug' | 'title' | 'stage'>)
      : null,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const detail = await getRegulationDetail(id);
  if (!detail) {
    return { title: 'Regulasi tidak ditemukan' };
  }
  const { regulation } = detail;
  const levelLabel = REGULATION_LEVEL_LABELS[regulation.level];
  const stLabel = STATUS_META[regulation.status].label;

  return {
    title: `${regulation.doc_number} — ${regulation.title}`,
    description:
      regulation.summary ||
      `${levelLabel} (${stLabel}) — JDIH Parlemen Chronicles DPM Poltek CWE.`,
    openGraph: {
      title: `${regulation.title} [${stLabel}]`,
      description: `${levelLabel} · ${regulation.doc_number} — Disahkan ${regulation.enacted_at}`,
      type: 'article',
    },
  };
}

export default async function RegulationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, meta] = await Promise.all([params, getPortalMeta()]);
  const detail = await getRegulationDetail(id);
  if (!detail) {
    notFound();
  }

  const { regulation, supersedes, supersededBy, sourceBill } = detail;
  const st = STATUS_META[regulation.status];

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap max-w-[960px]">
          <Breadcrumbs
            items={[
              { label: 'Regulasi', href: '/regulasi' },
              { label: regulation.doc_number },
            ]}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tinta)] pb-4">
            <LevelGlyph level={regulation.level} />
            <span className={`text-[0.95rem] font-semibold ${st.colorClass}`}>
              Status: {st.label}
            </span>
          </div>

          <h1 className="mt-6 text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.05]">
            {regulation.title}
          </h1>

          <p className="tabular mt-3 text-[1rem] font-medium text-[var(--redam)]">
            Nomor: {regulation.doc_number} — Disahkan {regulation.enacted_at}
          </p>

          {regulation.summary && (
            <p className="mt-6 max-w-[64ch] text-[1.0625rem]">{regulation.summary}</p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <a href={regulation.pdf_url} download className="btn btn-p">
              Unduh PDF
            </a>
            <a href={regulation.pdf_url} target="_blank" rel="noreferrer" className="btn btn-s">
              Buka di tab baru
            </a>
            <CopyVerificationLink path={`/regulasi/${regulation.id}`} />
          </div>

          {/* Silsilah Hukum & Verifikasi Keaslian */}
          <section className="mt-12 grid gap-6 border-t border-[var(--garis)] pt-8 md:grid-cols-2">
            <div className="card-flat p-6">
              <h2 className="disp text-[1.25rem]">Verifikasi dokumen resmi</h2>
              <p className="mt-2 text-[0.92rem] text-[var(--redam)]">
                Halaman ini adalah catatan resmi repositori JDIH Parlemen Chronicles. Pastikan status
                peraturan masih bertanda <strong>Berlaku</strong> sebelum dijadikan rujukan.
              </p>
              <p className="tabular mt-3 text-[0.82rem] text-[var(--redam)]">
                ID Verifikasi: {regulation.id}
              </p>
            </div>

            <div className="card-flat space-y-3 p-6">
              <h2 className="disp text-[1.25rem]">Silsilah legislasi</h2>

              {sourceBill ? (
                <p className="text-[0.92rem]">
                  <strong>Asal PROLEGMAS:</strong>{' '}
                  <Link href={`/regulasi/prolegmas?bill=${sourceBill.slug}`} className="link-u">
                    {sourceBill.title}
                  </Link>
                </p>
              ) : (
                <p className="text-[0.9rem] text-[var(--redam)]">
                  Tidak tertaut ke RUU PROLEGMAS tertentu.
                </p>
              )}

              {supersedes && (
                <p className="text-[0.92rem]">
                  <strong>Menggantikan / mengubah:</strong>{' '}
                  <Link href={`/regulasi/${supersedes.id}`} className="link-u">
                    {supersedes.doc_number} — {supersedes.title}
                  </Link>
                </p>
              )}

              {supersededBy && (
                <p className="text-[0.92rem] text-[var(--buah-teks)]">
                  <strong>Digantikan oleh:</strong>{' '}
                  <Link href={`/regulasi/${supersededBy.id}`} className="link-u">
                    {supersededBy.doc_number} — {supersededBy.title}
                  </Link>
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
