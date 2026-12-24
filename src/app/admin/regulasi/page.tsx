import { desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminRegulasiClient } from '@/components/admin/AdminRegulasiClient';
import { requireAdmin } from '@/lib/auth';
import { mapMinute, mapRegulation } from '@/lib/mappers';
import type { MinuteRecord, Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminRegulasiPage() {
  const session = await requireAdmin({ scope: 'jdih' });
  const db = await getDb();

  let regulations: Regulation[] = [];
  let minutes: MinuteRecord[] = [];

  if (db) {
    const [regRows, minRows] = await Promise.all([
      db.select().from(schema.regulations).orderBy(desc(schema.regulations.enactedAt)),
      db.select().from(schema.minutes).orderBy(desc(schema.minutes.meetingDate)),
    ]);
    regulations = regRows.map(mapRegulation);
    minutes = minRows.map(mapMinute);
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
