import { AdminNav } from '@/components/admin/AdminNav';
import { AdminAkunClient } from '@/components/admin/AdminAkunClient';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminAkunPage() {
  const session = await requireAdmin();

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Akun &amp; kata sandi</h1>
        <AdminAkunClient profile={session.profile} email={session.email} />
      </main>
    </div>
  );
}
