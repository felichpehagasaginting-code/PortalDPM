# Spec: Migrasi Database & Auth ke Cloudflare D1 (Tanpa R2, 100% Tanpa Kartu Kredit)

## Masalah, user, metrik sukses
- **Masalah:** Project Supabase Free Tier di `.env.local` tidak dapat dijangkau (`DNS name does not exist`), sehingga `GET /` tertahan **33,2 detik** akibat retry `AuthRetryableFetchError`. Selain itu, auto-pause 7 hari Supabase Free Tier rawan terulang saat libur atau masa PKL 6 bulan.
- **Solusi:** Pindah penuh ke **Cloudflare Workers + Cloudflare D1** (SQLite edge gratis 5 GB, **tanpa auto-pause**, **tanpa kartu kredit**, satu akun Cloudflare). **Skip Cloudflare R2** sepenuhnya agar tidak perlu mendaftarkan metode pembayaran.
- **Strategi file (tanpa R2):**
  - **Foto lampiran aspirasi** (sudah dikompres di perangkat via `src/lib/image-compress.ts`, target <= 500 KB, maks 1,5 MB) → disimpan langsung di tabel privat `aspiration_attachments` di **D1** (`BLOB` + `mime_type`), hanya bisa diunduh oleh admin terautentikasi lewat `/api/admin/aspirations/attachment?id=...` (lebih privat bagi pelapor anonim!).
  - **PDF regulasi, risalah, audit, dan policy brief** → disimpan di **Google Drive resmi DPM** (`dpmpoltekcwe@gmail.com`); admin cukup menempelkan tautan PDF di dashboard `/admin`.
  - **Foto profil DPM (opsional)** → URL eksternal atau disimpan sebagai `BLOB` terkompres (<= 300 KB) di `site_settings` / tabel media kecil di D1.
- **Metrik sukses:**
  - `GET /` merespons cepat tanpa error fetch / auto-pause.
  - Seluruh 16 tabel domain + 2 tabel auth berjalan di D1 lokal (`wrangler d1 --local`) dan remote.
  - 14 API route + semua halaman publik & `/admin` bekerja tanpa `@supabase/*`.
  - `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm check:budget`, dan `pnpm cf:build` (via WSL2/CI Linux) lulus.

## Scope (masuk / tidak masuk)
**Masuk:**
1. **Binding D1 di `wrangler.jsonc`:** tambah `d1_databases` dengan binding `DB` (tanpa `r2_buckets`).
2. **Schema Drizzle SQLite (`src/db/schema.ts`):** port 16 tabel dari `supabase/migrations/0001_mvp_schema.sql` dan `0004_phase2_and_links.sql`:
   - MVP (11): `admin_profiles`, `site_settings`, `active_students`, `regulations`, `bills`, `consultations`, `minutes`, `aspirations`, `reporter_vault`, `kpi_scores`, `audit_logs`, `rate_limits` *(catatan: 12 tabel di `0001`)*
   - Fase 2 (5): `financial_reports`, `skma_waves`, `policy_briefs`, `events`, `selegtif_registrations`
   - Baru untuk D1 & tanpa R2 (3): `admin_users` (email + password hash Web Crypto PBKDF2-SHA256 + salt), `admin_sessions` (token hash SHA-256 + expires_at), `aspiration_attachments` (`aspiration_id`, `mime_type`, `bytes BLOB`, `size_bytes`).
3. **Helper DB (`src/db/index.ts`):** mengambil binding `env.DB` dari `getCloudflareContext()` (`@opennextjs/cloudflare`), siap dipakai di route server/API.
4. **Pengganti Auth & RLS (`src/lib/auth.ts`, `src/proxy.ts`):**
   - Session cookie `HttpOnly; Secure (prod); SameSite=Lax`, disimpan ter-hash (SHA-256) di `admin_sessions`.
   - Password admin di-hash dengan **Web Crypto PBKDF2-SHA256** (100.000 iterasi + salt acak 16 byte) agar 100% native di Cloudflare Workers.
   - Karena SQLite/D1 tidak punya RLS bawaan, seluruh cek `superadmin`, `editor` (berbasis `scopes`), dan `bk_viewer` ditegakkan eksplisit di `requireAdminApi()` / `requireAdmin()`.
   - Akses dekripsi `reporter_vault` tetap memakai `src/lib/crypto.ts` (AES-256-GCM) dan **wajib** mencatat alasan ke `audit_logs`.
5. **Port 5 fungsi RPC Postgres menjadi fungsi TypeScript (`src/lib/queries/`):**
   - `consumeRateLimit` (tetap memprioritaskan header `cf-connecting-ip`)
   - `trackAspiration(ticketCode)`
   - `getHomeMetrics()`
   - `getConsultationCounts()`
   - `getSelegtifSummary()`
6. **Port 14 API route (`src/app/api/**`) & `src/lib/data.ts`:**
   - 10 route admin: `agenda`, `aspirations`, `bills`, `kpi`, `regulations`, `reports`, `riset`, `settings`, `students`, `users`
   - 4 route publik: `aspirations`, `aspirations/track`, `consultations`, `selegtif`
   - 1 route baru privat: `api/admin/aspirations/attachment` (stream foto BLOB dari D1 hanya untuk admin scope `aspirasi`).
   - 2 route auth baru: `api/admin/login`, `api/admin/logout`.
7. **Form admin PDF:** ubah input upload file PDF di `/admin/{regulasi,legislasi,riset,audit}` menjadi input tautan PDF Google Drive (validasi `https://` URL via Zod), tanpa menghapus opsi tampil/unduh di halaman publik.
8. **Hapus Supabase:** setelah semua lulus, copot `@supabase/ssr`, `@supabase/supabase-js`, dan `src/lib/supabase/*`.
9. **Dokumentasi:** perbarui `docs/RUNBOOK.md` & `PROJECT.md` (prosedur D1, backup export SQL, reset admin, dan `wrangler secret put`).

**Tidak masuk (di luar scope):**
- Cloudflare R2 atau penyedia storage berbayar/butuh kartu kredit.
- Perubahan desain UI publik (`Linen + Field`, tipografi `Chronicles`, `/studio`).
- Migrasi data lama dari Supabase (karena project Supabase saat ini tidak dapat dijangkau DNS-nya; mulai dari `drizzle/seed.sql` bersih).
- Cloudflare Turnstile (disiapkan sebagai langkah terpisah setelah D1 stabil).

## Alur utama dan edge case
1. **Mapping tipe Postgres → SQLite (D1):**
   - `uuid` → `text` (generated via `crypto.randomUUID()`).
   - `timestamptz` / `date` → `text` ISO-8601 (`new Date().toISOString()` / `YYYY-MM-DD`).
   - `jsonb` (`site_settings.value`, `audit_logs.meta`) → `text` (JSON serialized/parsed via Zod).
   - `text[]` (`admin_profiles.scopes`) → `text` JSON array.
   - `boolean` → `integer({ mode: 'boolean' })`.
2. **Batas ukuran baris D1 (2 MB):** upload foto aspirasi dibatasi ketat maksimal **1,5 MB** (setelah kompresi di perangkat biasanya 80–250 KB) dan hanya menerima MIME `image/jpeg`, `image/png`, `image/webp`. Jika lebih besar, API mengembalikan 413 dengan pesan jelas.
3. **Validasi URL Google Drive / PDF:** hanya menerima `https://` (tolak `javascript:`, `data:`, `http://`).
4. **Konkurensi rate limit:** `consumeRateLimit` memakai atomic `INSERT ... ON CONFLICT(key) DO UPDATE` di D1.
5. **Mode dev lokal tanpa remote Cloudflare:** `wrangler d1 migrations apply portal-dpm-db --local` + `pnpm cf:preview` (via WSL2) atau mock DB in-memory untuk unit test.
6. **Build di Windows:** `@opennextjs/cloudflare` kena `EPERM: symlink` di Windows; deploy & preview penuh dilakukan via **WSL2** atau **GitHub Actions (`ubuntu-latest`)**.

## Data, arsitektur, stack (versi dari lockfile, bukan tebakan)
- **Stack aktif:** Next.js `16.5.3`, React `19.3.1`, TypeScript `5.9.3`, Zod `^4.6.7`, Vitest `^5.1.2`, Playwright `1.66.1`, `@opennextjs/cloudflare` `1.21.2`, `wrangler` `4.177.0`.
- **Dependency baru (butuh izin sebelum install):**
  - `drizzle-orm` (runtime, ringan, native D1)
  - `drizzle-kit` (devDependency, generate migrasi SQL)
  - *Tidak perlu library auth berat* — session cookie + Web Crypto PBKDF2-SHA256 cukup (~80 baris kode, nol dependency baru, 100% kompatibel Workers!).
- **Environment variables / secrets:**
  - `NIM_HASH_SECRET` (`wrangler secret put`)
  - `VAULT_ENCRYPTION_KEY` (`wrangler secret put`)
  - `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (hanya untuk script seed lokal/CLI, tidak di-hardcode di repo).

## Arah desain (desktop dan mobile; satu signature element, rujuk kit-ui)
- Tidak mengubah arah desain **Parlemen Chronicles** (`Linen #F1EBE0` + `Field #22301F`).
- Penyesuaian minimal di form `/admin`: mengganti input file PDF menjadi input URL Google Drive dengan helper singkat (`"Tempel link berbagi Google Drive (akses: siapa saja dengan tautan)"`) + validasi inline.

## Security dan biaya (input mana yang gak dipercaya, siapa user-nya, biaya per bulan)
- **Input tidak dipercaya:** form publik (`aspirations`, `consultations`, `selegtif`, `track`), foto upload (validasi magic bytes/MIME + batas 1,5 MB), tautan PDF admin (wajib `https://`), form login admin (rate limit via `cf-connecting-ip`).
- **Otorisasi pengganti RLS:** **setiap** endpoint `/api/admin/**` wajib memanggil `requireAdminApi({ scope?, roles? })`; tidak ada query admin tanpa cek session valid & status `is_active = true`.
- **Password & session:** hash PBKDF2-SHA256 + salt unik + perbandingan *timing-safe*; token session random 32 byte, disimpan sebagai SHA-256 hash di DB; cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi.
- **Biaya per bulan:** **Rp 0 / bulan** (Cloudflare Workers Free + D1 Free 5 GB + Google Drive DPM, **tanpa kartu kredit**).

## Langkah kerja (slice kecil + cara verifikasi per slice)
1. **Slice 1 — Setup D1 & Drizzle:** install `drizzle-orm` & `drizzle-kit` (setelah izin), tambah `d1_databases` ke `wrangler.jsonc`, buat `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, generate migrasi + `drizzle/seed.sql`. Verifikasi: `wrangler d1 migrations apply --local`, `pnpm typecheck`.
2. **Slice 2 — Auth & Session Native Workers:** buat `src/lib/password.ts` (PBKDF2 Web Crypto + timing-safe compare), tulis ulang `src/lib/auth.ts`, `src/lib/admin-api.ts`, `src/proxy.ts`, tambah `api/admin/{login,logout}/route.ts`, update halaman `/admin/login`. Verifikasi: unit test hash/verify password + login/logout + cek proteksi `/admin` tanpa cookie.
3. **Slice 3 — Query Layer Publik & RPC Replacement:** port `src/lib/data.ts`, `src/lib/rate-limit.ts`, `src/lib/audit.ts`, dan 5 fungsi RPC ke `src/lib/queries/`. Verifikasi: unit test rate-limit/tracking/metrics + `pnpm typecheck`.
4. **Slice 4 — API Routes Publik + Lampiran BLOB D1:** port `aspirations`, `aspirations/track`, `consultations`, `selegtif`, dan tambah `api/admin/aspirations/attachment`. Verifikasi: unit test validasi BLOB & MIME.
5. **Slice 5 — API Routes Admin & Form URL PDF:** port 10 route `api/admin/*`, ubah form upload PDF di `/admin/{regulasi,legislasi,riset,audit}` ke URL Google Drive (`https://`). Verifikasi: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
6. **Slice 6 — Cleanup Supabase & Dokumentasi:** hapus `@supabase/ssr`, `@supabase/supabase-js`, `src/lib/supabase/*`, update `docs/RUNBOOK.md`, `PROJECT.md`, dan siapkan panduan deploy D1 remote + WSL2/GitHub Actions. Verifikasi: `grep supabase src/` → 0 match, `pnpm build`, `pnpm check:budget`, `pnpm test:e2e`.

## Definisi selesai (perintah cek yang harus lolos + screenshot apa yang harus ada)
- `pnpm typecheck` → exit 0
- `pnpm lint` → exit 0
- `pnpm test` → semua unit test lulus (termasuk test password PBKDF2, URL PDF validation, dan BLOB limit)
- `pnpm build` → exit 0
- `pnpm check:budget` → exit 0
- `pnpm exec wrangler d1 migrations apply portal-dpm-db --local` → sukses
- `grep` `@supabase` di `src/` & `package.json` → 0 match
- `docs/RUNBOOK.md` diperbarui dengan perintah backup/restore D1 & tambah admin cadangan.
- Screenshot `375px` & `1440px` untuk `/admin/login` & `/admin/regulasi` (form URL PDF).
