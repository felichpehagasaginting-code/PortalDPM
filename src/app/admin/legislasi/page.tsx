import { asc, desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminLegislasiClient } from '@/components/admin/AdminLegislasiClient';
import { requireAdmin } from '@/lib/auth';
import { mapBill, mapConsultation } from '@/lib/mappers';
import type { Bill, Consultation, Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminLegislasiPage() {
  const session = await requireAdmin({ scope: 'legislasi' });
  const db = await getDb();

  let bills: Bill[] = [];
  let consultations: Consultation[] = [];
  let regulations: Pick<Regulation, 'id' | 'doc_number' | 'title'>[] = [];

  if (db) {
    const [bRows, cRows, rRows] = await Promise.all([
      db.select().from(schema.bills).orderBy(asc(schema.bills.sortOrder)),
      db.select().from(schema.consultations).orderBy(desc(schema.consultations.createdAt)).limit(200),
      db
        .select({
          id: schema.regulations.id,
          doc_number: schema.regulations.docNumber,
          title: schema.regulations.title,
        })
        .from(schema.regulations)
        .orderBy(desc(schema.regulations.enactedAt)),
    ]);
    bills = bRows.map(mapBill);
    consultations = cRows.map(mapConsultation);
    regulations = rRows;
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
