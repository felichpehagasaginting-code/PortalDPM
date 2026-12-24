import { eq } from 'drizzle-orm';
import { ImageResponse } from 'next/og';
import { getDb, schema } from '@/db';
import { mapRegulation } from '@/lib/mappers';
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
  const db = await getDb();

  let reg: Regulation | null = null;
  if (db) {
    const rows = await db
      .select()
      .from(schema.regulations)
      .where(eq(schema.regulations.id, id))
      .limit(1);
    reg = rows[0] ? mapRegulation(rows[0]) : null;
  }

  const levelLabel = reg ? REGULATION_LEVEL_LABELS[reg.level] : 'JDIH Parlemen Chronicles';
  const statusLabel = reg ? STATUS_TEXT[reg.status] : 'VERIFIKASI DOKUMEN';
  const title = reg?.title ?? 'Repositori Produk Hukum DPM Poltek CWE';
  const docNumber = reg ? `${reg.doc_number} · Disahkan ${reg.enacted_at}` : 'Parlemen Chronicles';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F1EBE0',
          color: '#1E1B18',
          padding: '64px',
          borderTop: '14px solid #22301F',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#22301F' }}>
            Parlemen Chronicles — JDIH DPM Poltek CWE
          </div>
          <div
            style={{
              backgroundColor: reg?.status === 'dicabut' ? '#9B2C2C' : '#A8341F',
              color: '#F6F1E6',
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
          <div style={{ fontSize: 26, color: '#554E45', fontWeight: 600 }}>{levelLabel}</div>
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
            borderTop: '2px solid #1E1B18',
            paddingTop: 24,
            fontSize: 24,
            color: '#554E45',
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
