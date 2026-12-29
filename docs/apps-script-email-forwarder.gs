/**
 * Google Apps Script Web App — Pengirim Notifikasi Email Gratis untuk Portal Parlemen Chronicles.
 *
 * Cara pasang (akun resmi dpmpoltekcwe@gmail.com):
 * 1. Buka https://script.google.com menggunakan akun dpmpoltekcwe@gmail.com -> Project Baru.
 * 2. Tempel seluruh isi file ini ke Code.gs.
 * 3. Buka Project Settings -> Script Properties, tambahkan:
 *    - NOTIFY_SECRET : string acak panjang (sama dengan secret NOTIFY_WEBHOOK_SECRET di Cloudflare Worker)
 *    - NOTIFY_TO     : dpmpoltekcwe@gmail.com (atau pisahkan koma untuk multi-penerima, mis. email Ketum, Waketum I/II, Komisi III)
 * 4. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me (dpmpoltekcwe@gmail.com)
 *    - Who has access: Anyone
 * 5. Salin Web App URL lalu simpan ke Cloudflare Worker secret NOTIFY_WEBHOOK_URL,
 *    serta set NOTIFY_EMAIL_PROVIDER=apps_script.
 * 6. Opsional: pasang Gmail Filter pada subjek "[Parlemen Chronicles]" / "[Pengingat SLA 48 Jam]"
 *    untuk meneruskan otomatis ke email pengurus terkait.
 */

function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('NOTIFY_SECRET') || '';
    var defaultRecipient = props.getProperty('NOTIFY_TO') || Session.getEffectiveUser().getEmail();

    if (!expectedSecret) {
      return jsonResponse({ ok: false, error: 'NOTIFY_SECRET not configured' });
    }

    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!payload.secret || payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized' });
    }

    var to = payload.to || defaultRecipient;
    var subject = String(payload.subject || '[Parlemen Chronicles] Notifikasi').slice(0, 200);
    var body = String(payload.text || '').slice(0, 4000);

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body,
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
