import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptVaultValue, encryptVaultValue, hashNim, normalizeNim } from '@/lib/crypto';
import {
  aspirationCreateSchema,
  calculateKpiTotal,
  consultationCreateSchema,
  getDaysRemaining,
  isConsultationOpen,
  isMinuteOnTime,
  nimSchema,
  ticketCodeSchema,
} from '@/lib/validation';

describe('crypto helpers', () => {
  it('normalizes and deterministically hashes NIM with HMAC-SHA256', () => {
    const secret = 'test-secret-key-minimum-16-chars';
    expect(normalizeNim(' 2025 15001 ')).toBe('202515001');
    const h1 = hashNim('202515001', secret);
    const h2 = hashNim(' 2025 15001 ', secret);
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toContain('202515001');
  });

  it('encrypts and decrypts reporter_vault payloads via AES-256-GCM', () => {
    const key = crypto.randomBytes(32);
    const cipher = encryptVaultValue('202515001', key);
    expect(cipher.split(':')).toHaveLength(3);
    expect(cipher).not.toContain('202515001');
    expect(decryptVaultValue(cipher, key)).toBe('202515001');
  });

  it('rejects tampered vault ciphertext', () => {
    const key = crypto.randomBytes(32);
    const cipher = encryptVaultValue('202515001', key);
    const parts = cipher.split(':');
    parts[2] = parts[2].replace(/^./, parts[2][0] === 'a' ? 'b' : 'a');
    expect(() => decryptVaultValue(parts.join(':'), key)).toThrow();
  });
});

describe('validation & domain logic', () => {
  it('validates 9-digit NIM and ticket code formats', () => {
    expect(nimSchema.safeParse('202515001').success).toBe(true);
    expect(nimSchema.safeParse('12345').success).toBe(false);
    expect(nimSchema.safeParse('2025abc01').success).toBe(false);

    expect(ticketCodeSchema.safeParse('asp-2026-0042').data).toBe('ASP-2026-0042');
    expect(ticketCodeSchema.safeParse('BAD-123').success).toBe(false);
  });

  it('validates aspiration and consultation payloads', () => {
    const aspOk = aspirationCreateSchema.safeParse({
      nim: '202515001',
      category: 'pkl',
      description: 'Atap barak blok B bocor dan air bersih mati sejak dua hari lalu.',
      isAnonymous: true,
    });
    expect(aspOk.success).toBe(true);

    const consOk = consultationCreateSchema.safeParse({
      billId: '550e8400-e29b-41d4-a716-446655440000',
      nim: '202515001',
      prodi: 'D3 Budidaya Perkebunan',
      articleRef: 'Pasal 10 ayat (1)',
      feedback: 'Perlu penambahan klausul batas waktu pengembalian uang saku PKL maksimal 7 hari.',
    });
    expect(consOk.success).toBe(true);
  });

  it('evaluates 7-day public consultation window and remaining days', () => {
    const now = new Date('2026-11-29T10:00:00Z');
    const start = '2026-11-28T00:00:00Z';
    const end = '2026-12-05T00:00:00Z';
    expect(isConsultationOpen(3, start, end, now)).toBe(true);
    expect(isConsultationOpen(4, start, end, now)).toBe(false);
    expect(getDaysRemaining(end, now)).toBe(6);
  });

  it('evaluates H+3 meeting minutes timeliness and weighted KPI total', () => {
    expect(isMinuteOnTime('2026-11-20', '2026-11-23T15:00:00Z')).toBe(true);
    expect(isMinuteOnTime('2026-11-20', '2026-11-24T01:00:00Z')).toBe(false);

    expect(
      calculateKpiTotal({ gbhpk: 82, budget: 74, participation: 69, admin: 88 }),
    ).toEqual({ total: 77.55, flag: 'lulus' });

    expect(
      calculateKpiTotal({ gbhpk: 60, budget: 60, participation: 60, admin: 60 }),
    ).toEqual({ total: 60, flag: 'pembinaan' });
  });
});

import { buildDimCsv, buildDimMarkdown, groupConsultationsForDim } from '@/lib/dim-export';
import {
  calculateDirectorateResponseRate,
  selegtifRegisterSchema,
} from '@/lib/validation';
import type { Consultation } from '@/types/database';

describe('phase 2 helpers & DIM generator', () => {
  it('groups consultations by article_ref and generates Markdown and CSV DIM exports', () => {
    const sample: Consultation[] = [
      {
        id: '1',
        bill_id: 'b1',
        nim_hash: 'h1',
        prodi: 'D3 Budidaya Perkebunan',
        article_ref: 'Pasal 12',
        feedback: 'Perjelas standar APD kebun.',
        created_at: '2026-11-28T10:00:00Z',
      },
      {
        id: '2',
        bill_id: 'b1',
        nim_hash: 'h2',
        prodi: 'D4 Teknologi Rekayasa Perangkat Lunak',
        article_ref: 'Pasal 12',
        feedback: 'Tambahkan sanksi keterlambatan uang saku.',
        created_at: '2026-11-29T10:00:00Z',
      },
    ];

    const grouped = groupConsultationsForDim(sample);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].entries).toHaveLength(2);

    const md = buildDimMarkdown('RUU PKL', sample);
    expect(md).toContain('## Pasal 12');
    expect(md).toContain('Perjelas standar APD kebun.');

    const csv = buildDimCsv('RUU PKL', sample);
    expect(csv).toContain('"Pasal / Ayat"');
    expect(csv).toContain('"D3 Budidaya Perkebunan"');
  });

  it('validates SELEGTIF registration and Directorate response rate', () => {
    expect(
      selegtifRegisterSchema.safeParse({
        nim: '202515001',
        fullName: 'Budi Santoso',
        prodi: 'D3 Budidaya Perkebunan',
        angkatan: '2025',
        motivation: 'Ingin belajar teknik legal drafting dan pengawasan anggaran ormawa.',
      }).success,
    ).toBe(true);

    expect(
      calculateDirectorateResponseRate([
        { directorate_status: 'diajukan' },
        { directorate_status: 'dibahas' },
        { directorate_status: 'diakomodasi' },
        { directorate_status: 'diakomodasi' },
      ]),
    ).toBe(75);

    expect(calculateDirectorateResponseRate([])).toBeNull();
  });
});

import { extractStoragePath } from '@/lib/storage-cleanup';

describe('storage cleanup helpers', () => {
  it('extracts bucket-relative object path from Supabase Storage public URL', () => {
    expect(
      extractStoragePath(
        'https://sqwlfjnewzwszeniyfpy.supabase.co/storage/v1/object/public/regulations/2027/abc-123.pdf',
        'regulations',
      ),
    ).toBe('2027/abc-123.pdf');

    expect(
      extractStoragePath(
        'https://sqwlfjnewzwszeniyfpy.supabase.co/storage/v1/object/public/profil/foto.webp?t=123',
        'profil',
      ),
    ).toBe('foto.webp');

    expect(extractStoragePath('https://example.com/other.pdf', 'regulations')).toBeNull();
    expect(extractStoragePath(null, 'regulations')).toBeNull();
  });
});

import { buildHierarchySamples, buildOrmawaKpiSummary } from '@/lib/home-helpers';
import type { KpiScore } from '@/types/database';

describe('home summary helpers', () => {
  it('computes per-ormawa average KPI and pembinaan flag', () => {
    const scores: KpiScore[] = [
      {
        id: '1',
        ormawa: 'BEM Poltek CWE',
        program: 'A',
        quarter: 1,
        score_gbhpk: 80,
        score_budget: 80,
        score_participation: 80,
        score_admin: 80,
        total: 80,
        flag: 'lulus',
        note: null,
        created_at: '',
      },
      {
        id: '2',
        ormawa: 'HIMA Logistik',
        program: 'B',
        quarter: 1,
        score_gbhpk: 60,
        score_budget: 60,
        score_participation: 60,
        score_admin: 60,
        total: 60,
        flag: 'pembinaan',
        note: null,
        created_at: '',
      },
    ];

    const summary = buildOrmawaKpiSummary(scores);
    expect(summary).toHaveLength(2);
    expect(summary[0]).toMatchObject({ ormawa: 'BEM Poltek CWE', avgTotal: 80, flag: 'lulus' });
    expect(summary[1]).toMatchObject({ ormawa: 'HIMA Logistik', avgTotal: 60, flag: 'pembinaan' });
  });

  it('builds 5-level hierarchy samples prioritizing active regulations', () => {
    const samples = buildHierarchySamples([
      {
        id: 'r1',
        level: 1,
        doc_number: 'AD/ART 2027',
        title: 'Konstitusi IKM',
        status: 'berlaku',
        enacted_at: '2027-01-01',
      },
    ]);
    expect(samples).toHaveLength(5);
    expect(samples[0]).toMatchObject({ level: 1, id: 'r1', docNumber: 'AD/ART 2027' });
    expect(samples[4]).toMatchObject({ level: 5, id: null });
  });
});
