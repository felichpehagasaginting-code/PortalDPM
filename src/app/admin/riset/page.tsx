import { asc, desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminRisetClient } from '@/components/admin/AdminRisetClient';
import { requireAdmin } from '@/lib/auth';
import { mapPolicyBrief, mapSkmaWave } from '@/lib/mappers';
import type { PolicyBrief, SkmaWave } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminRisetPage() {
  const session = await requireAdmin({ scope: 'aspirasi' });
  const db = await getDb();

  let waves: SkmaWave[] = [];
  let briefs: PolicyBrief[] = [];

  if (db) {
    const [wRows, bRows] = await Promise.all([
      db.select().from(schema.skmaWaves).orderBy(asc(schema.skmaWaves.waveNumber)),
      db.select().from(schema.policyBriefs).orderBy(desc(schema.policyBriefs.publishedAt)),
    ]);
    waves = wRows.map(mapSkmaWave);
    briefs = bRows.map(mapPolicyBrief);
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
