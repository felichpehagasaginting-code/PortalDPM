export const DEFAULT_PEMIRA_URL = 'https://smart-pemira-poltek-cwe.vercel.app';

export type PemiraState = 'open' | 'closed' | 'freeze' | 'pleno' | 'unavailable';

export interface PemiraCandidateSummary {
  id: string;
  category: 'PRESMA' | 'DPM' | 'HIMA';
  studyProgramId: string | null;
  number: number;
  presidentName: string;
  viceName: string | null;
  secondViceName: string | null;
  vision: string;
}

export interface PemiraPublicStatus {
  state: PemiraState;
  label: string;
  legalBasis: string;
  votingOpen: boolean;
  emergencyFreeze: boolean;
  plenoUnlocked: boolean;
  dptTotal: number | null;
  voted: number | null;
  turnoutPct: number | null;
  candidates: PemiraCandidateSummary[];
  fetchedAt: string;
}

export function sanitizeExternalUrl(raw: string | undefined, fallback: string): string {
  const candidate = (raw ?? '').trim().replace(/\/+$/, '');
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:') return parsed.toString().replace(/\/+$/, '');
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString().replace(/\/+$/, '');
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function getPemiraBaseUrl(): string {
  return sanitizeExternalUrl(process.env.NEXT_PUBLIC_PEMIRA_URL, DEFAULT_PEMIRA_URL);
}

function asNonNegativeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.floor(value);
}

function asValidCategory(value: unknown): PemiraCandidateSummary['category'] | null {
  if (value === 'PRESMA' || value === 'DPM' || value === 'HIMA') return value;
  return null;
}

export function derivePemiraState(flags: {
  votingOpen: boolean;
  emergencyFreeze: boolean;
  plenoUnlocked: boolean;
}): { state: PemiraState; label: string } {
  if (flags.emergencyFreeze) {
    return { state: 'freeze', label: 'Dihentikan sementara' };
  }
  if (flags.plenoUnlocked) {
    return { state: 'pleno', label: 'Sidang pleno terbuka' };
  }
  if (flags.votingOpen) {
    return { state: 'open', label: 'Pemungutan dibuka' };
  }
  return { state: 'closed', label: 'Pemungutan belum dibuka' };
}

export function parsePemiraPortalPayload(raw: unknown): PemiraPublicStatus | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.votingOpen !== 'boolean') return null;

  const votingOpen = obj.votingOpen;
  const emergencyFreeze = obj.emergencyFreeze === true;
  const plenoUnlocked = obj.plenoUnlocked === true;
  const { state, label } = derivePemiraState({ votingOpen, emergencyFreeze, plenoUnlocked });

  const stats =
    obj.stats && typeof obj.stats === 'object'
      ? (obj.stats as Record<string, unknown>)
      : null;

  const dptTotal = stats ? asNonNegativeInt(stats.dptTotal) : null;
  const voted = stats ? asNonNegativeInt(stats.voted) : null;
  const turnoutPct =
    dptTotal !== null && dptTotal > 0 && voted !== null
      ? Math.round((Math.min(voted, dptTotal) / dptTotal) * 1000) / 10
      : null;

  const rawCandidates = Array.isArray(obj.candidates) ? obj.candidates : [];
  const candidates: PemiraCandidateSummary[] = [];
  for (const item of rawCandidates) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const category = asValidCategory(c.category);
    const id = typeof c.id === 'string' ? c.id.trim() : '';
    const presidentName = typeof c.presidentName === 'string' ? c.presidentName.trim() : '';
    const num = asNonNegativeInt(c.number);
    if (!category || !id || !presidentName || num === null) continue;
    candidates.push({
      id,
      category,
      studyProgramId: typeof c.studyProgramId === 'string' ? c.studyProgramId : null,
      number: num,
      presidentName,
      viceName: typeof c.viceName === 'string' && c.viceName.trim() ? c.viceName.trim() : null,
      secondViceName:
        typeof c.secondViceName === 'string' && c.secondViceName.trim()
          ? c.secondViceName.trim()
          : null,
      vision: typeof c.vision === 'string' ? c.vision.trim() : '',
    });
  }

  return {
    state,
    label,
    legalBasis:
      typeof obj.legalBasis === 'string' && obj.legalBasis.trim()
        ? obj.legalBasis.trim()
        : 'Ketetapan DPM No. 005/DPM-CWE/KEP/VII/2024',
    votingOpen,
    emergencyFreeze,
    plenoUnlocked,
    dptTotal,
    voted,
    turnoutPct,
    candidates,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getPemiraStatus(): Promise<PemiraPublicStatus | null> {
  const baseUrl = getPemiraBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/public/portal`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    return parsePemiraPortalPayload(json);
  } catch {
    return null;
  }
}
