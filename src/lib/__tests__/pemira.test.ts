import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PEMIRA_URL,
  parsePemiraPortalPayload,
  sanitizeExternalUrl,
} from '@/lib/pemira';

describe('parsePemiraPortalPayload', () => {
  it('parses an open voting payload with turnout and valid candidates', () => {
    const result = parsePemiraPortalPayload({
      votingOpen: true,
      emergencyFreeze: false,
      plenoUnlocked: false,
      legalBasis: 'TAP DPM 005/2024',
      stats: { dptTotal: 200, voted: 125, turnoutPct: 62.5 },
      candidates: [
        {
          id: 'cand-1',
          category: 'DPM',
          studyProgramId: null,
          number: 1,
          presidentName: 'Calon Ketua Umum',
          viceName: 'Calon Ketua 1',
          secondViceName: 'Calon Ketua 2',
          vision: 'Parlemen terbuka.',
        },
        {
          id: 'bad-category',
          category: 'INVALID',
          number: 2,
          presidentName: 'Ignored',
        },
      ],
    });

    expect(result).not.toBeNull();
    expect(result?.state).toBe('open');
    expect(result?.label).toBe('Pemungutan dibuka');
    expect(result?.dptTotal).toBe(200);
    expect(result?.voted).toBe(125);
    expect(result?.turnoutPct).toBe(62.5);
    expect(result?.candidates).toHaveLength(1);
    expect(result?.candidates[0].secondViceName).toBe('Calon Ketua 2');
  });

  it('prioritizes emergency freeze over votingOpen and plenoUnlocked', () => {
    const result = parsePemiraPortalPayload({
      votingOpen: true,
      emergencyFreeze: true,
      plenoUnlocked: true,
      stats: { dptTotal: 0, voted: 0 },
    });

    expect(result?.state).toBe('freeze');
    expect(result?.turnoutPct).toBeNull();
  });

  it('reports pleno state when unlocked without freeze', () => {
    const result = parsePemiraPortalPayload({
      votingOpen: false,
      emergencyFreeze: false,
      plenoUnlocked: true,
    });

    expect(result?.state).toBe('pleno');
    expect(result?.dptTotal).toBeNull();
  });

  it('returns null for malformed or missing votingOpen payloads', () => {
    expect(parsePemiraPortalPayload(null)).toBeNull();
    expect(parsePemiraPortalPayload('bad')).toBeNull();
    expect(parsePemiraPortalPayload({ stats: { dptTotal: 10 } })).toBeNull();
  });
});

describe('sanitizeExternalUrl', () => {
  it('allows https and trims trailing slashes', () => {
    expect(
      sanitizeExternalUrl('https://smart-pemira-poltek-cwe.vercel.app///', DEFAULT_PEMIRA_URL),
    ).toBe('https://smart-pemira-poltek-cwe.vercel.app');
  });

  it('rejects javascript: and non-localhost http URLs', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)', DEFAULT_PEMIRA_URL)).toBe(
      DEFAULT_PEMIRA_URL,
    );
    expect(sanitizeExternalUrl('http://evil.example.com', DEFAULT_PEMIRA_URL)).toBe(
      DEFAULT_PEMIRA_URL,
    );
  });

  it('allows localhost http for local verification', () => {
    expect(sanitizeExternalUrl('http://localhost:3001/', DEFAULT_PEMIRA_URL)).toBe(
      'http://localhost:3001',
    );
  });
});
