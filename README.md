# Portal Parlemen Chronicles — DPM Poltek CWE

Portal resmi **Dewan Perwakilan Mahasiswa Politeknik Kelapa Sawit Citra Widya Edukasi** periode **2027**. Dibangun supaya aturan kampus, progres legislasi, evaluasi program kerja ormawa, riset kebijakan, dan saluran aspirasi mahasiswa tertulis rapi, terbuka, dan mudah diakses — termasuk dari sinyal terbatas saat mahasiswa sedang PKL.

- **Portal publik:** [chronicles.dpmcwe.workers.dev](https://chronicles.dpmcwe.workers.dev)
- **Hub Pemira digital (live):** [chronicles.dpmcwe.workers.dev/pemira](https://chronicles.dpmcwe.workers.dev/pemira) ↔ [smart-pemira-poltek-cwe.vercel.app](https://smart-pemira-poltek-cwe.vercel.app)
- **Studio tipografi botani:** [chronicles.dpmcwe.workers.dev/studio](https://chronicles.dpmcwe.workers.dev/studio)
- **Panel admin:** [chronicles.dpmcwe.workers.dev/admin/login](https://chronicles.dpmcwe.workers.dev/admin/login)

![Animasi typing Chronicles](docs/assets/chronicles-typing.gif)

---

## Fitur Utama

### Publik (tanpa login)
- **Beranda (`/`)** — hero interaktif *Chronicles* (animasi ketik lembut, bunga poppy & kupu-kupu otomatis, mendukung `prefers-reduced-motion`), 4 angka langsung dari database, sorotan RUU uji publik, dan jadwal sidang.
- **Profil Lembaga (`/profil`)** — filosofi Parlemen Chronicles, visi & 5 misi, 4 nilai perjuangan, struktur Dewan Inti/Komisi/Badan Kehormatan, dan **6 poin Pakta Integritas**.
- **JDIH & Regulasi (`/regulasi`, `/regulasi/prolegmas`, `/regulasi/risalah`)** — arsip 5 hierarki hukum, pencarian & filter URL, tracker PROLEGMAS 5 tahap + form masukan pasal (7 hari uji publik), dan arsip risalah sidang (target ≤ H+3).
- **Aspirasi (`/aspirasi`)** — pelaporan dengan validasi NIM (anonimitas terjaga), kompresi foto adaptif di perangkat (≤ 1,45 MB, guard server 1,5 MB), simpan draf luring di `localStorage`, pelacak tiket publik ber-rate-limit (`ASP-YYYY-XXXX-RRR`, kompatibel kode lama, SLA respon awal ≤ 48 jam), dan Turnstile anti-bot opsional.
- **Rapor KPI Ormawa (`/rapor`)** — evaluasi 4 bobot (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%; batas lulus ≥ 65) serta arsip laporan audit/keuangan.
- **Riset & Advokasi (`/riset`)** — survei kesejahteraan mahasiswa (SKMA) dan arsip *Policy Brief* termasuk status respon Direktorat.
- **Agenda & SELEGTIF (`/agenda`)** — jadwal kegiatan serta pendaftaran Sekolah Legislatif Vokasi.
- **Pemira Digital (`/pemira`)** — hub informasi & status live (buka/tutup, freeze, pleno, partisipasi tanpa angka perolehan suara, ringkasan paslon) tersinkron dari **Smart Pemira** (`GET /api/public/portal`), lengkap dengan tautan bilik suara, cek struk, dan verifikasi Berita Acara.
- **Studio Chronicles (`/studio`)** — generator tipografi botani (mode Type & Poster, 10 palet, ekspor PNG/SVG).
- **Pusat Bantuan (`/bantuan`)** — kamus istilah legislatif dan panduan penggunaan portal.

### Panel Admin (`/admin`)
- Berbasis peran: **`superadmin`**, **`editor`** (per scope: `jdih`, `legislasi`, `kpi`, `aspirasi`, `keuangan`, `kader`), dan **`bk_viewer`** (Badan Kehormatan — baca-saja `Audit Log Permanen`).
- **Checklist go-live** di `/admin` (status whitelist NIM, minimal 2 `superadmin`, tiket sisa SLA ≤ 12 jam), ganti sandi mandiri di **`/admin/akun`** (mencabut sesi perangkat lain), reset sandi pengurus & guard anti-lockout *last-superadmin*.
- Kelola regulasi, risalah, RUU & ekspor DIM (Markdown/CSV), tiket aspirasi + lampiran foto privat, brankas identitas (wajib alasan & masuk audit log), KPI, laporan keuangan, SKMA/Policy Brief, **siklus angkatan NIM** (aktif/nonaktif massal per angkatan, cek hash NIM, impor CSV/TXT), dan profil lembaga.
- Seluruh aksi hapus memakai dialog konfirmasi aksesibel, helper `adminFetch` terpusat untuk pemulihan sesi `401`, dan indikator `busyId` per baris.

---

## Arsitektur & Tech Stack

Portal ini berjalan **100% di paket gratis Cloudflare** — **tanpa Supabase dan tanpa R2**:

```mermaid
flowchart LR
  U["Browser / HP Mahasiswa"] --> W["Cloudflare Worker<br/>(chronicles · OpenNext)"]
  W --> D1[("Cloudflare D1 (SQLite)<br/>portal-dpm-db · 21 tabel")]
  W --> S["Admin Session & Auth<br/>(PBKDF2-SHA256 + cookie HttpOnly)"]
  W -. "tautan https://" .-> G["Google Drive Resmi DPM<br/>(PDF Regulasi, Risalah, Brief)"]
  U --> |"foto aspirasi <= 1,5 MB"| D1
```

| Lapisan | Teknologi |
| :-- | :-- |
| Framework | Next.js `16.5.3` (App Router, Turbopack), React `19`, TypeScript `5.9.3` |
| Gaya & Tipografi | Tailwind CSS `4`, `Bricolage Grotesque`, `Plus Jakarta Sans`, `Playfair Display` 600 (self-hosted, `preload: false`) |
| Animasi | GSAP `3.15` + Lenis `1.3` (khusus Beranda & Profil; halaman kerja bebas GSAP/Lenis) |
| Database | Cloudflare D1 (SQLite) + `drizzle-orm` `0.45.4` + `drizzle-kit` `0.31.11` |
| Hosting & Deploy | Cloudflare Workers via `@opennextjs/cloudflare` `1.21.2`, `wrangler` `4.177.0`, GitHub Actions |
| Validasi & Uji | Zod `4`, Vitest `5`, Playwright `1.66`, ESLint `10` |

---

## Keamanan & Privasi

- **NIM Mahasiswa:** di-hash deterministik dengan **HMAC-SHA256** (`NIM_HASH_SECRET`). Identitas pelapor aspirasi anonim dienkripsi **AES-256-GCM** (`VAULT_ENCRYPTION_KEY`) di tabel terpisah `reporter_vault`; setiap pembacaan wajib mengisi alasan dan tercatat di `audit_logs`.
- **NIM Pengurus:** disimpan di key terpisah `site_settings.leadership_private` yang **tidak pernah** dikirim ke halaman publik, HTML/RSC payload, atau repo Git. Hanya `superadmin` yang bisa melihat & mengubahnya di `/admin/profil`.
- **Auth & CSRF Admin:** cookie sesi `pc_admin_session` (`HttpOnly; SameSite=Lax; Secure` di produksi) + hash SHA-256 di `admin_sessions` + kata sandi **Web Crypto PBKDF2-SHA256** (100.000 iterasi) + verifikasi `Origin`/`Referer` same-origin pada mutasi cookie-auth.
- **HTTP Security Headers & Monitoring:** `CSP` (`frame-ancestors 'none'; base-uri 'self'; form-action 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, endpoint `/api/health` (`SELECT 1`), Cloudflare Workers Logs bebas PII, notifikasi email tanpa PII via Google Apps Script ([docs/apps-script-email-forwarder.gs](docs/apps-script-email-forwarder.gs)), cron pemeliharaan & pengingat SLA ≤ 12 jam (`.github/workflows/maintenance-cron.yml`), dan backup D1 terenkripsi harian (`.github/workflows/backup-d1.yml`).
- **Dokumen & Lampiran:** lampiran foto aspirasi privat disimpan sebagai `BLOB` di D1 (maks 1,5 MB, JPG/PNG/WebP) dan hanya disajikan via `/api/admin/aspirations/attachment` (`nosniff`, `inline`) untuk admin berizin. Dokumen publik PDF wajib memakai tautan `https://` tervalidasi.
- **Anti-Spam & Anti-Bot:** rate limit atomik di D1 (`cf-connecting-ip`) termasuk `/api/aspirations/track` (`25/5 menit`), dukungan opsional **Cloudflare Turnstile** dengan kuota Wi-Fi kampus yang adil (`30/jam` per IP + `3–6/jam` per hash NIM).

---

## Dewan Inti Periode 2027 & Dokumen Resmi

- **Ketua Umum:** Felich Pehagasa Ginting *(Teknologi Rekayasa Perangkat Lunak)*
- **Wakil Ketua Umum I:** Stiven Jhonatan Bangun *(Budidaya Perkebunan Kelapa Sawit, Angkatan 2025)*
- **Wakil Ketua Umum II:** Muhammad Nazif Fathoni *(Teknologi Produksi Tanaman Perkebunan, Angkatan 2026)*
- *Ketua Komisi, Ketua Badan, Sekretaris Jenderal, Bendahara Umum, dan anggota menyusul setelah proses open recruitment selesai.*

Dokumen rujukan (versi teks bersih tanpa NIM/data pribadi):
- [Draf Pakta Integritas Bakal Calon DPM KBM PKS-CWE](docs/pakta-integritas-draf.md)
- [Policy Brief Musma `001/PB/DPM-CWE/XII/2026` — Disetujui & ditandatangani Direktur Utama](docs/policy-brief-musma-2026.md)
- [Runbook Operasional, Backup, Cron & Deploy Cloudflare](docs/RUNBOOK.md)
- [Template Email Forwarder Gratis (Google Apps Script)](docs/apps-script-email-forwarder.gs)
- [Desain Sistem (`DESIGN.md`)](DESIGN.md) · [PRD (`PRD.md`)](PRD.md) · [Heuristik UX (`UX-HEURISTICS.md`)](UX-HEURISTICS.md)

---

## Menjalankan di Lokal & Verifikasi

```bash
pnpm install
pnpm exec wrangler d1 migrations apply portal-dpm-db --local
pnpm exec wrangler d1 execute portal-dpm-db --local --file=./drizzle/seed.sql
pnpm dev
```

Perintah verifikasi:

```bash
pnpm typecheck      # TypeScript strict check
pnpm lint           # ESLint
pnpm test           # Unit test (Vitest — 38 tes: core, security, pemira)
pnpm build          # Production build Next.js
pnpm check:budget   # Guard ukuran bundle & halaman kerja bebas GSAP/Lenis
pnpm test:e2e       # Smoke test Playwright (juga dijalankan otomatis di CI Ubuntu)
```

Build & deploy Cloudflare Workers dijalankan lewat GitHub Actions ([`.github/workflows/deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml)) di `ubuntu-latest` karena `opennextjs-cloudflare` memiliki keterbatasan symlink di Windows. Portal ini juga terhubung dua arah dengan **Smart Pemira** (`NEXT_PUBLIC_PEMIRA_URL`, default `https://smart-pemira-poltek-cwe.vercel.app`) yang berbagi palet **Linen + Field + Poppy** dan tipografi Chronicles. Detail operasional ada di [docs/RUNBOOK.md](docs/RUNBOOK.md).

---

## Kontak Sekretariat

- **Alamat:** Jl. Gapura No. 8, Kp. Rawa Banteng, Cibuntu, Bekasi, Jawa Barat 17520
- **Email:** `dpmpoltekcwe@gmail.com`
- **Instagram:** `@dpm.poltekcwe`

`#ParlemenChronicles` · `#VokasiBerdaulat` · `#KawalDenganData`
