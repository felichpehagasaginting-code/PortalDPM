import { ImageResponse } from 'next/og';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { REGULATION_LEVEL_LABELS } from '@/lib/validation';
import type { Regulation } from '@/types/database';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const STATUS_TEXT: Record<Regulation['status'], string> = {
  berlaku: 'BERLAKU',
  diubah: 'DIUBAH',
  dicabut: 'DICABUT',
};

export default async function RegulationOgImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  let reg: Regulation | null = null;
  if (supabase) {
    const { data } = await supabase
      .from('regulations')
      .select('*')
      .eq('id', id)
      .maybeSingle<Regulation>();
    reg = data ?? null;
  }

  const levelLabel = reg ? REGULATION_LEVEL_LABELS[reg.level] : 'JDIH Parlemen Aksara';
  const statusLabel = reg ? STATUS_TEXT[reg.status] : 'VERIFIKASI DOKUMEN';
  const title = reg?.title ?? 'Repositori Produk Hukum DPM Poltek CWE';
  const docNumber = reg ? `${reg.doc_number} · Disahkan ${reg.enacted_at}` : 'Parlemen Aksara';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#EEF1EB',
          color: '#14211A',
          padding: '64px',
          borderTop: '14px solid #0F3B2A',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#0F3B2A' }}>
            Parlemen Aksara — JDIH DPM Poltek CWE
          </div>
          <div
            style={{
              backgroundColor: reg?.status === 'dicabut' ? '#A32A2A' : '#E8541A',
              color: reg?.status === 'dicabut' ? '#EEF1EB' : '#14211A',
              padding: '10px 22px',
              borderRadius: 6,
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            {statusLabel}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 26, color: '#5B6A61', fontWeight: 600 }}>{levelLabel}</div>
          <div
            style={{
              fontSize: 54,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            {title.slice(0, 110)}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '2px solid #14211A',
            paddingTop: 24,
            fontSize: 24,
            color: '#5B6A61',
          }}
        >
          <div>{docNumber}</div>
          <div>dpmpoltekcwe</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
