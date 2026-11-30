import type { Consultation } from '@/types/database';

export interface DimGroup {
  articleRef: string;
  entries: Array<{
    prodi: string;
    feedback: string;
    createdAt: string;
  }>;
}

export function groupConsultationsForDim(consultations: Consultation[]): DimGroup[] {
  const map = new Map<string, DimGroup['entries']>();
  for (const item of consultations) {
    const ref = item.article_ref.trim() || 'Umum';
    const list = map.get(ref) ?? [];
    list.push({
      prodi: item.prodi,
      feedback: item.feedback,
      createdAt: item.created_at,
    });
    map.set(ref, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'id'))
    .map(([articleRef, entries]) => ({ articleRef, entries }));
}

export function buildDimMarkdown(billTitle: string, consultations: Consultation[]): string {
  const groups = groupConsultationsForDim(consultations);
  const lines: string[] = [
    `# Daftar Inventarisasi Masalah (DIM)`,
    ``,
    `**Rancangan:** ${billTitle}`,
    `**Total masukan:** ${consultations.length}`,
    ``,
  ];

  if (groups.length === 0) {
    lines.push('Belum ada masukan pasal yang tercatat.');
    return lines.join('\n');
  }

  for (const group of groups) {
    lines.push(`## ${group.articleRef}`);
    lines.push('');
    lines.push('| No | Program Studi | Usulan Redaksi & Alasan | Sikap Komisi I | Catatan Rapat |');
    lines.push('| :-- | :-- | :-- | :-- | :-- |');
    group.entries.forEach((entry, idx) => {
      const cleanFeedback = entry.feedback.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|');
      lines.push(`| ${idx + 1} | ${entry.prodi} | ${cleanFeedback} | _Menunggu pembahasan_ | |`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""').replace(/[\r\n]+/g, ' ');
  return `"${safe}"`;
}

export function buildDimCsv(billTitle: string, consultations: Consultation[]): string {
  const groups = groupConsultationsForDim(consultations);
  const rows: string[] = [
    ['Rancangan', 'Pasal / Ayat', 'Program Studi', 'Usulan Redaksi', 'Tanggal Masuk', 'Sikap Komisi I', 'Catatan Rapat']
      .map(escapeCsvCell)
      .join(','),
  ];

  for (const group of groups) {
    for (const entry of group.entries) {
      rows.push(
        [
          billTitle,
          group.articleRef,
          entry.prodi,
          entry.feedback,
          entry.createdAt.slice(0, 10),
          'Menunggu pembahasan',
          '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }

  return rows.join('\n');
}
