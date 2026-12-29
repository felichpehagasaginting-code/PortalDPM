import { describe, expect, it } from 'vitest';
import { isSameOriginRequest } from '@/lib/admin-api';
import { canAccessScope, canViewAudit } from '@/lib/auth';
import { DEFAULT_PORTAL_META } from '@/lib/data';
import { buildNewAspirationEmail, buildSlaReminderEmail } from '@/lib/notify';
import { consultationCreateSchema, ticketCodeSchema } from '@/lib/validation';
import type { AdminProfile } from '@/types/database';

function makeProfile(overrides: Partial<AdminProfile>): AdminProfile {
  return {
    user_id: 'u-1',
    display_name: 'Pengurus Uji',
    role: 'editor',
    scopes: [],
    is_active: true,
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('RBAC authorization matrix', () => {
  it('grants superadmin all scopes and audit access when active', () => {
    const superadmin = makeProfile({ role: 'superadmin' });
    expect(canAccessScope(superadmin, 'jdih')).toBe(true);
    expect(canAccessScope(superadmin, 'aspirasi')).toBe(true);
    expect(canAccessScope(superadmin, 'keuangan')).toBe(true);
    expect(canViewAudit(superadmin)).toBe(true);
  });

  it('restricts editor strictly to assigned scopes and denies audit', () => {
    const editorKeuangan = makeProfile({ role: 'editor', scopes: ['keuangan'] });
    expect(canAccessScope(editorKeuangan, 'keuangan')).toBe(true);
    expect(canAccessScope(editorKeuangan, 'kpi')).toBe(false);
    expect(canAccessScope(editorKeuangan, 'aspirasi')).toBe(false);
    expect(canViewAudit(editorKeuangan)).toBe(false);
  });

  it('allows bk_viewer read-only audit access and denies editor scopes', () => {
    const bk = makeProfile({ role: 'bk_viewer', scopes: ['aspirasi'] });
    expect(canViewAudit(bk)).toBe(true);
    expect(canAccessScope(bk, 'aspirasi')).toBe(false);
  });

  it('denies all access for deactivated admin profiles', () => {
    const inactiveSuper = makeProfile({ role: 'superadmin', is_active: false });
    expect(canAccessScope(inactiveSuper, 'jdih')).toBe(false);
    expect(canViewAudit(inactiveSuper)).toBe(false);
  });
});

describe('CSRF same-origin verification', () => {
  it('accepts matching Origin and Host headers', () => {
    const h = new Headers({
      host: 'chronicles.dpmcwe.workers.dev',
      origin: 'https://chronicles.dpmcwe.workers.dev',
      'sec-fetch-site': 'same-origin',
    });
    expect(isSameOriginRequest(h)).toBe(true);
  });

  it('rejects cross-site Sec-Fetch-Site and mismatched Origin', () => {
    expect(
      isSameOriginRequest(
        new Headers({
          host: 'chronicles.dpmcwe.workers.dev',
          'sec-fetch-site': 'cross-site',
        }),
      ),
    ).toBe(false);

    expect(
      isSameOriginRequest(
        new Headers({
          host: 'chronicles.dpmcwe.workers.dev',
          origin: 'https://evil.example.com',
        }),
      ),
    ).toBe(false);
  });

  it('accepts requests without Origin when Referer matches host', () => {
    const h = new Headers({
      host: 'chronicles.dpmcwe.workers.dev',
      referer: 'https://chronicles.dpmcwe.workers.dev/admin/aspirasi',
    });
    expect(isSameOriginRequest(h)).toBe(true);
  });
});

describe('ticket codes, seeded bill IDs, and PII-free notifications', () => {
  it('accepts both legacy sequential and new random-suffix ticket codes', () => {
    expect(ticketCodeSchema.safeParse('ASP-2026-0042').success).toBe(true);
    expect(ticketCodeSchema.safeParse('asp-2027-0001-k7m').data).toBe('ASP-2027-0001-K7M');
    expect(ticketCodeSchema.safeParse('ASP-2027-0001-TOOLONG').success).toBe(false);
  });

  it('accepts both seeded slug IDs and UUIDs for public consultation bills', () => {
    const base = {
      nim: '202515001',
      prodi: 'D4 Teknologi Rekayasa Perangkat Lunak',
      articleRef: 'Pasal 5 ayat (1)',
      feedback: 'Tambahkan batas waktu publikasi LPJ maksimal 14 hari kalender.',
    };
    expect(consultationCreateSchema.safeParse({ ...base, billId: 'bill-ormawa-002' }).success).toBe(
      true,
    );
    expect(
      consultationCreateSchema.safeParse({
        ...base,
        billId: '550e8400-e29b-41d4-a716-446655440000',
      }).success,
    ).toBe(true);
    expect(consultationCreateSchema.safeParse({ ...base, billId: '../bad' }).success).toBe(false);
  });

  it('builds strictly PII-free email payloads for new aspirations and SLA reminders', () => {
    const newMail = buildNewAspirationEmail({
      ticketCode: 'ASP-2027-0009-X4P',
      category: 'pkl',
      isAnonymous: true,
      slaDeadlineAt: '2027-01-17T08:00:00Z',
      siteUrl: 'https://chronicles.dpmcwe.workers.dev',
    });
    expect(newMail.subject).toContain('ASP-2027-0009-X4P');
    expect(newMail.text).toContain('https://chronicles.dpmcwe.workers.dev/admin/aspirasi');
    expect(newMail.text).toContain('tidak dikirim melalui email');

    const reminder = buildSlaReminderEmail(
      [{ ticketCode: 'ASP-2027-0009-X4P', category: 'asrama', hoursRemaining: 5.2 }],
      'https://chronicles.dpmcwe.workers.dev',
    );
    expect(reminder.subject).toContain('1 Tiket');
    expect(reminder.text).toContain('ASP-2027-0009-X4P');
    expect(reminder.text).toContain('/admin/aspirasi?filter=urgent');
  });

  it('keeps public PortalMeta defaults completely free of private officer NIM fields', () => {
    expect('waketum1_nim' in DEFAULT_PORTAL_META).toBe(false);
    expect('waketum2_nim' in DEFAULT_PORTAL_META).toBe(false);
  });
});
