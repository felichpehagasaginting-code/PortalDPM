'use client';

import { useToast } from '@/components/ui/Toast';

export function CopyVerificationLink({ path }: { path: string }) {
  const { showToast } = useToast();

  async function handleCopy() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Tautan verifikasi disalin');
    } catch {
      showToast('Salin tautan dari bilah alamat browser');
    }
  }

  return (
    <button type="button" className="btn btn-s" onClick={handleCopy}>
      Salin tautan verifikasi
    </button>
  );
}
