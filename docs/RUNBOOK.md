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

## 4. Backup, Privasi & Keamanan

- Backup berkala database D1:
  ```powershell
  pnpm exec wrangler d1 export portal-dpm-db --remote --output=backup-dpm.sql
  ```
- **Privasi NIM pengurus:** NIM Wakil Ketua Umum I/II (dan pengurus lain bila ditambahkan) disimpan terpisah pada key `site_settings.leadership_private` yang hanya dibaca & diubah oleh `superadmin` melalui `/admin/profil`. **Jangan pernah** menaruh NIM mentah di `portal_meta`, `drizzle/seed.sql`, atau file publik di Git.
- **Rotasi secret:** rotasi `CLOUDFLARE_API_TOKEN` jika pernah dibagikan atau terekspos di log/chat, lalu perbarui secret di GitHub Repository Secrets.
- **Jangan pernah** membagikan `NIM_HASH_SECRET` atau `VAULT_ENCRYPTION_KEY` di repositori publik atau grup chat.
- Pastikan minimal **2 orang berbeda angkatan** memegang akun `superadmin` dan akses akun Cloudflare + GitHub sebelum periode PKL dimulai.
- Sebelum merotasi `NIM_HASH_SECRET`, ingat bahwa seluruh `nim_hash` pada `active_students` perlu diimpor ulang agar pencocokan tetap konsisten.
