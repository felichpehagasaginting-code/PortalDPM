import type { KpiScore, Regulation } from '@/types/database';

export interface OrmawaKpiItem {
  ormawa: string;
  avgTotal: number;
  count: number;
  flag: 'lulus' | 'pembinaan';
}

export interface HierarchySample {
  level: 1 | 2 | 3 | 4 | 5;
  id: string | null;
  docNumber: string | null;
  title: string | null;
}

export function buildOrmawaKpiSummary(scores: KpiScore[]): OrmawaKpiItem[] {
  const grouped = new Map<string, number[]>();
  for (const row of scores) {
    const list = grouped.get(row.ormawa) ?? [];
    list.push(Number(row.total));
    grouped.set(row.ormawa, list);
  }

  return Array.from(grouped.entries())
    .map(([ormawa, totals]) => {
      const avg =
        Math.round((totals.reduce((sum, n) => sum + n, 0) / totals.length) * 10) / 10;
      return {
        ormawa,
        avgTotal: avg,
        count: totals.length,
        flag: avg >= 65 ? ('lulus' as const) : ('pembinaan' as const),
      };
    })
    .sort((a, b) => b.avgTotal - a.avgTotal);
}

export function buildHierarchySamples(
  regulations: Pick<Regulation, 'id' | 'level' | 'doc_number' | 'title' | 'status' | 'enacted_at'>[],
): HierarchySample[] {
  const levels: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];
  return levels.map((lvl) => {
    const match = regulations.find((r) => r.level === lvl && r.status === 'berlaku') ??
      regulations.find((r) => r.level === lvl);
    return {
      level: lvl,
      id: match?.id ?? null,
      docNumber: match?.doc_number ?? null,
      title: match?.title ?? null,
    };
  });
}
