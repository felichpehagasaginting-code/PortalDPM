import { getCloudflareContext } from '@opennextjs/cloudflare';
import { ASPIRATION_CATEGORIES } from '@/lib/constants';
import { logServerError } from '@/lib/logger';
import type { AspirationCategory } from '@/types/database';

export interface EmailMessage {
  subject: string;
  text: string;
}

export interface NewAspirationNotifyInput {
  ticketCode: string;
  category: AspirationCategory;
  isAnonymous: boolean;
  slaDeadlineAt: string;
  siteUrl?: string;
}

export interface UrgentTicketDigestItem {
  ticketCode: string;
  category: AspirationCategory;
  hoursRemaining: number;
}

const DEFAULT_SITE_URL = 'https://chronicles.dpmcwe.workers.dev';

function categoryLabel(category: AspirationCategory): string {
  return ASPIRATION_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

function formatWib(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

/**
 * Pure payload builder for new aspiration notifications.
 * Intentionally excludes reporter description, NIM, contact, and attachments (0 PII).
 */
export function buildNewAspirationEmail(input: NewAspirationNotifyInput): EmailMessage {
  const baseUrl = (input.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(
    /\/+$/,
    '',
  );
  const label = categoryLabel(input.category);
  const modeLabel = input.isAnonymous
    ? 'Anonim terverifikasi (identitas tersimpan di brankas)'
    : 'Terverifikasi (mengizinkan kontak Komisi III)';

  return {
    subject: `[Parlemen Chronicles] Tiket Aspirasi Baru ${input.ticketCode}`,
    text: [
      'Halo Komisi III & Dewan Inti DPM Poltek CWE,',
      '',
      'Ada aspirasi baru yang masuk melalui Portal Parlemen Chronicles:',
      `- Kode tiket   : ${input.ticketCode}`,
      `- Kategori     : ${label}`,
      `- Mode pelapor : ${modeLabel}`,
      `- Batas SLA    : ${formatWib(input.slaDeadlineAt)} WIB (target respon awal <= 48 jam)`,
      '',
      'Demi privasi pelapor, isi laporan dan identitas tidak dikirim melalui email.',
      `Silakan buka panel admin untuk menindaklanjuti: ${baseUrl}/admin/aspirasi`,
    ].join('\n'),
  };
}

/**
 * Pure payload builder for SLA <= 12h reminder digest. Strictly 0 PII.
 */
export function buildSlaReminderEmail(
  urgentTickets: UrgentTicketDigestItem[],
  siteUrl?: string,
): EmailMessage {
  const baseUrl = (siteUrl || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(
    /\/+$/,
    '',
  );
  const lines = urgentTickets.map((t) => {
    const statusText =
      t.hoursRemaining <= 0
        ? 'LEWAT batas SLA 48 jam'
        : `sisa ~${Math.ceil(t.hoursRemaining)} jam`;
    return `- ${t.ticketCode} (${categoryLabel(t.category)}) — ${statusText}`;
  });

  return {
    subject: `[Pengingat SLA 48 Jam] ${urgentTickets.length} Tiket Aspirasi Perlu Respon Awal`,
    text: [
      'Halo Komisi III & Dewan Inti DPM Poltek CWE,',
      '',
      `Terdapat ${urgentTickets.length} tiket aspirasi yang mendekati atau melewati batas SLA 48 jam:`,
      ...lines,
      '',
      `Buka antrean mendesak di panel admin: ${baseUrl}/admin/aspirasi?filter=urgent`,
    ].join('\n'),
  };
}

/**
 * Sends a plain-text notification email using either:
 * 1) Google Apps Script Web App on dpmpoltekcwe@gmail.com (`NOTIFY_EMAIL_PROVIDER=apps_script`)
 * 2) Resend REST API (`NOTIFY_EMAIL_PROVIDER=resend`)
 * Returns false cleanly (no throw) when unconfigured so dev/CI never breaks.
 */
export async function sendAdminNotificationEmail(message: EmailMessage): Promise<boolean> {
  const provider = (process.env.NOTIFY_EMAIL_PROVIDER ?? '').trim().toLowerCase();
  if (!provider) {
    return false;
  }

  try {
    if (provider === 'apps_script') {
      const webhookUrl = process.env.NOTIFY_WEBHOOK_URL?.trim();
      const webhookSecret = process.env.NOTIFY_WEBHOOK_SECRET?.trim();
      if (!webhookUrl || !webhookSecret) {
        return false;
      }

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: webhookSecret,
          to: process.env.NOTIFY_EMAIL_TO?.trim() || undefined,
          subject: message.subject,
          text: message.text,
        }),
      });
      if (!res.ok) {
        logServerError('notify:apps_script', new Error(`HTTP ${res.status}`));
        return false;
      }
      return true;
    }

    if (provider === 'resend') {
      const apiKey = process.env.RESEND_API_KEY?.trim();
      const toEmail = process.env.NOTIFY_EMAIL_TO?.trim() || 'dpmpoltekcwe@gmail.com';
      const fromEmail =
        process.env.NOTIFY_EMAIL_FROM?.trim() || 'Parlemen Chronicles <onboarding@resend.dev>';
      if (!apiKey) {
        return false;
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: message.subject,
          text: message.text,
        }),
      });
      if (!res.ok) {
        logServerError('notify:resend', new Error(`HTTP ${res.status}`));
        return false;
      }
      return true;
    }
  } catch (err) {
    logServerError(`notify:${provider}`, err);
  }

  return false;
}

/**
 * Runs a non-blocking task via Cloudflare Workers ExecutionContext.waitUntil when available,
 * falling back to fire-and-forget in plain Next.js dev mode.
 */
export async function scheduleBackgroundTask(promise: Promise<unknown>): Promise<void> {
  const safePromise = promise.catch((err) => {
    logServerError('background_task', err);
  });

  try {
    const { ctx } = await getCloudflareContext({ async: true });
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(safePromise);
      return;
    }
  } catch {
    // Plain next dev without Cloudflare context
  }

  void safePromise;
}
