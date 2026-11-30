import { AdminNav } from '@/components/admin/AdminNav';
import { AdminAgendaClient } from '@/components/admin/AdminAgendaClient';
import { canAccessScope, requireAdmin } from '@/lib/auth';
import { decryptVaultValue } from '@/lib/crypto';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { EventItem, SelegtifRegistration } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminAgendaPage() {
  const session = await requireAdmin();
  if (!canAccessScope(session.profile, 'kader') && !canAccessScope(session.profile, 'jdih')) {
    return (
      <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
        <AdminNav profile={session.profile} email={session.email} />
        <main className="wrap py-12">
          <p>Akun kamu tidak memiliki izin untuk mengelola agenda dan SELEGTIF.</p>
        </main>
      </div>
    );
  }

  const adminDb = createAdminSupabaseClient();
  let events: EventItem[] = [];
  let participants: Array<{
    id: string;
    fullName: string;
    prodi: string;
    angkatan: string;
    motivation: string;
    status: SelegtifRegistration['status'];
    created_at: string;
  }> = [];

  if (adminDb) {
    const [evRes, selRes] = await Promise.all([
      adminDb.from('events').select('*').order('event_date', { ascending: true }),
      canAccessScope(session.profile, 'kader')
        ? adminDb
            .from('selegtif_registrations')
            .select('*')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    events = (evRes.data ?? []) as EventItem[];
    const rawParticipants = (selRes.data ?? []) as SelegtifRegistration[];
    participants = rawParticipants.map((p) => {
      let decodedName = 'Peserta terenkripsi';
      try {
        decodedName = decryptVaultValue(p.full_name_encrypted);
      } catch {
        // Fallback if encryption key rotates
      }
      return {
        id: p.id,
        fullName: decodedName,
        prodi: p.prodi,
        angkatan: p.angkatan,
        motivation: p.motivation,
        status: p.status,
        created_at: p.created_at,
      };
    });
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Agenda & SELEGTIF CWE</h1>
        <AdminAgendaClient initialEvents={events} initialParticipants={participants} />
      </main>
    </div>
  );
}
