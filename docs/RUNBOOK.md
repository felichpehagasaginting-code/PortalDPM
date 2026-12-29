# Runbook Operasional — Portal Parlemen Chronicles

Dokumen ini disiapkan untuk Dewan Inti, Badan TI & PDD, serta **minimal 2 admin cadangan lintas angkatan** agar portal tetap berjalan normal selama masa PKL 6 bulan.

## 1. Peran & Pembagian Akses (`/admin`)

1. **`superadmin` (Ketua Umum + min. 2 admin cadangan):** Mengelola akun & scope admin, mengimpor daftar NIM mahasiswa aktif, mengubah metadata profil/tautan foto DPM, serta mengakses seluruh modul.
2. **`editor` (per scope):**
   - `jdih`: Tambah/ubah status regulasi JDIH & arsip risalah sidang (target ≤ H+3) menggunakan tautan PDF `https://`.
   - `legislasi`: Kelola RUU PROLEGMAS, tautan Naskah Akademik/Draf (`https://`), buka uji publik 7 hari, baca masukan pasal & ekspor DIM.
   - `aspirasi`: Kelola tiket aspirasi (target respon awal ≤ 48 jam), lihat lampiran foto privat dari D1, isi catatan tindak lanjut, akses brankas identitas (wajib isi alasan, otomatis masuk audit log).
   - `kpi`: Input skor KPI program kerja ormawa (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%) & laporan audit/keuangan (`https://`).
   - `keuangan`: Mengelola laporan audit/keuangan (`https://`).
3. **`bk_viewer` (Badan Kehormatan — Badan TI & PDD, PSDO, Kestari):** Akses baca-saja ke `Audit Log Permanen` (`/admin/audit`) untuk pengawasan etik.

## 2. Arsitektur Penyimpanan (Cloudflare D1, tanpa R2)

- **Database:** Cloudflare D1 (SQLite) dengan Drizzle ORM (`src/db/schema.ts`, binding `DB`).
- **Lampiran foto aspirasi (privat):** Dikompres di perangkat pengguna (maks **1,5 MB** agar aman di bawah batas baris D1 2 MB) dan disimpan sebagai `BLOB` di tabel `aspiration_attachments`. Hanya bisa diakses oleh admin `aspirasi` yang sudah login melalui `/api/admin/aspirations/attachment?id=...`.
- **Dokumen PDF & foto profil (publik):** Tanpa Cloudflare R2/kartu kredit. Unggah PDF ke **Google Drive resmi DPM** (`dpmpoltekcwe@gmail.com`), atur akses baca publik (*Anyone with the link can view*), lalu tempel tautan `https://` ke form admin.

## 3. Setup Awal Cloudflare D1 & Deploy

1. Login dan buat database D1:
   ```powershell
   pnpm exec wrangler login
   pnpm exec wrangler d1 create portal-dpm-db
   ```
   Salin `database_id` hasil perintah di atas ke `wrangler.jsonc`. Untuk produksi saat ini:
   - Worker: **`chronicles`** (`https://chronicles.dpmcwe.workers.dev`)
   - D1 Database: **`portal-dpm-db`** (`1424e18f-17de-49cb-8f9f-b6c0bca5e15f`, region `APAC-SIN`)

2. Terapkan migrasi dan seed awal ke D1 remote (atau gunakan `--local` untuk uji lokal):
   ```powershell
   pnpm exec wrangler d1 migrations apply portal-dpm-db --remote
   pnpm exec wrangler d1 execute portal-dpm-db --remote --file=./drizzle/seed.sql
   ```

3. Set secret produksi di Cloudflare Workers:
   ```powershell
   pnpm exec wrangler secret put NIM_HASH_SECRET
   pnpm exec wrangler secret put VAULT_ENCRYPTION_KEY
   ```

4. Buat akun `superadmin` pertama di D1 menggunakan hash PBKDF2-SHA256 (`src/lib/password.ts` — format `pbkdf2$<iterations>$<saltHex>$<hashHex>`):
   - Masukkan satu baris ke `admin_users` (`id`, `email`, `password_hash`, `created_at`).
   - Masukkan baris pasangan ke `admin_profiles` (`user_id`, `display_name`, `role = 'superadmin'`, `scopes = '["jdih","legislasi","kpi","aspirasi","keuangan","kader"]'`, `is_active = 1`).
   - Setelah berhasil login di `/admin/login`, tambahkan minimal 2 admin cadangan lewat `/admin/mahasiswa`.

5. Build & deploy Cloudflare Workers:
   - Di **Windows**, `opennextjs-cloudflare build` bisa gagal pada tahap symlink (`EPERM`).
   - Deploy produksi dijalankan lewat **GitHub Actions** ([`.github/workflows/deploy-cloudflare.yml`](../.github/workflows/deploy-cloudflare.yml)) di `ubuntu-latest` dengan 2 GitHub Repository Secrets:
     - `CLOUDFLARE_API_TOKEN` (izin: *Workers Scripts Edit* & *D1 Edit*)
     - `CLOUDFLARE_ACCOUNT_ID`
   - Buka tab **Actions → Deploy Cloudflare Workers → Run workflow** untuk merilis versi baru.

## 4. Notifikasi Email (Gratis) & Pengingat SLA 48 Jam

1. **Pasang Google Apps Script di akun `dpmpoltekcwe@gmail.com`:**
   - Salin [docs/apps-script-email-forwarder.gs](./apps-script-email-forwarder.gs) ke `script.google.com` → Deploy sebagai **Web app** (*Execute as: Me*, *Who has access: Anyone*).
   - Set Script Properties: `NOTIFY_SECRET` (string acak) dan `NOTIFY_TO` (`dpmpoltekcwe@gmail.com` atau daftar email dipisah koma).
   - Simpan secret di Cloudflare Worker:
     ```powershell
     pnpm exec wrangler secret put NOTIFY_EMAIL_PROVIDER   # isi: apps_script
     pnpm exec wrangler secret put NOTIFY_WEBHOOK_URL      # URL Web App Apps Script
     pnpm exec wrangler secret put NOTIFY_WEBHOOK_SECRET   # sama dengan NOTIFY_SECRET
     ```
   - Pasang **Gmail Filter** pada subjek `[Parlemen Chronicles]` dan `[Pengingat SLA 48 Jam]` untuk meneruskan otomatis ke email Waketum I, Waketum II, dan Komisi III (atau kirim ringkasannya ke grup WhatsApp).
   - **Privasi:** email notifikasi hanya memuat kode tiket, kategori, batas SLA, dan tautan `/admin/aspirasi` (nol deskripsi & nol NIM).

2. **Aktifkan Cron Pemeliharaan & Pengingat SLA 12 Jam:**
   - Buat secret acak minimal 24 karakter lalu simpan ke **Cloudflare Worker (`CRON_SECRET`)** dan **GitHub Secret (`CRON_SECRET`)**.
   - Workflow `.github/workflows/maintenance-cron.yml` otomatis memanggil `POST /api/internal/maintenance` pukul `08.00` & `20.00 WIB` untuk membersihkan sesi/rate-limit kedaluwarsa dan mengirim email pengingat bila ada tiket dengan sisa SLA ≤ 12 jam.

## 5. Cloudflare Turnstile Anti-Bot (Opsional, Gratis)

- Buat widget di **Cloudflare Dashboard → Turnstile** untuk domain `chronicles.dpmcwe.workers.dev` (mode *Managed*).
- Simpan `TURNSTILE_SECRET_KEY` via `pnpm exec wrangler secret put TURNSTILE_SECRET_KEY`, dan set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` sebagai variable build/deploy.
- Saat Turnstile aktif, kuota IP Wi-Fi kampus pada form aspirasi/uji publik/SELEGTIF otomatis naik menjadi `30 req/jam` per IP dengan batas tambahan per hash NIM (`3–6 req/jam`).

## 6. Backup Terenkripsi, Restore & Keamanan

- **Backup otomatis harian:** `.github/workflows/backup-d1.yml` berjalan setiap hari pukul `03.00 WIB`, mengekspor `portal-dpm-db`, menguji integritas restore di SQLite, mengenkripsi dump dengan AES-256 (`BACKUP_ENCRYPTION_PASSPHRASE`), dan menyimpan artifact terenkripsi selama 30 hari.
- **Cara dekripsi & restore darurat:**
  ```bash
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -in backup-dpm-YYYY-MM-DD.sql.enc -out restore.sql
  pnpm exec wrangler d1 execute portal-dpm-db --remote --file=./restore.sql
  rm -f restore.sql
  ```
- Backup manual cepat:
  ```powershell
  pnpm exec wrangler d1 export portal-dpm-db --remote --output=backup-dpm.sql
  ```
- **Ganti & reset kata sandi:** setiap pengurus dapat mengganti sandinya sendiri di `/admin/akun` (sesi perangkat lain otomatis keluar). Jika lupa sandi, `superadmin` dapat mereset dari `/admin/mahasiswa` (sistem menolak penonaktifan satu-satunya `superadmin` aktif).
- **Admin cadangan lintas angkatan:** tambahkan akun `superadmin` untuk **Wakil Ketua Umum I** (Angkatan 2025) & **Wakil Ketua Umum II** (Angkatan 2026) melalui `/admin/mahasiswa`, dan bagikan `BACKUP_ENCRYPTION_PASSPHRASE` secara aman kepada keduanya.
- **Privasi NIM pengurus:** NIM Wakil Ketua Umum I/II disimpan terpisah pada key `site_settings.leadership_private` yang hanya dibaca & diubah oleh `superadmin` melalui `/admin/profil`. **Jangan pernah** menaruh NIM mentah di `portal_meta`, `drizzle/seed.sql`, atau file publik di Git.
- **Rotasi secret:** rotasi `CLOUDFLARE_API_TOKEN` jika pernah dibagikan atau terekspos di log/chat, lalu perbarui secret di GitHub Repository Secrets.
- **Jangan pernah** membagikan `NIM_HASH_SECRET`, `VAULT_ENCRYPTION_KEY`, `CRON_SECRET`, atau `BACKUP_ENCRYPTION_PASSPHRASE` di repositori publik atau grup chat.
- Sebelum merotasi `NIM_HASH_SECRET`, ingat bahwa seluruh `nim_hash` pada `active_students` perlu diimpor ulang agar pencocokan tetap konsisten.

## 7. Integrasi Dua Arah dengan Smart Pemira

- Halaman `/pemira` dan section `/#pemira` membaca status live (buka/tutup, freeze, pleno, tingkat partisipasi, ringkasan paslon tanpa perolehan suara) dari `GET ${NEXT_PUBLIC_PEMIRA_URL}/api/public/portal` (server-side, timeout `3.5s`, revalidate `60s`, fallback aman bila Smart Pemira sedang tidak terjangkau).
- Default `NEXT_PUBLIC_PEMIRA_URL`: `https://smart-pemira-poltek-cwe.vercel.app`. Di sisi Smart Pemira, variabel `NEXT_PUBLIC_CHRONICLES_URL` default ke `https://chronicles.dpmcwe.workers.dev`.
- Keduanya berbagi palet **Linen (`#F1EBE0`) + Field (`#22301F`) + Poppy (`#D9472B`/`#A8341F`)** dan tipografi `Bricolage Grotesque`, `Plus Jakarta Sans`, dan `Playfair Display 600`.
