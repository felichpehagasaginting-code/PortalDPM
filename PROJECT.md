# Project context (isi per project; AI wajib baca sebelum edit pertama)
Nama & tujuan: Portal Parlemen Chronicles — portal resmi DPM Politeknik Kelapa Sawit Citra Widya Edukasi periode 2027 (JDIH/regulasi, PROLEGMAS & uji publik, aspirasi dengan anonimitas terverifikasi NIM, rapor KPI ormawa, riset/SKMA, agenda & SELEGTIF, Studio Chronicles, admin).
Tipe project (web fullstack / landing-portfolio / AI-agent / mobile / IoT): web fullstack
Stack dan versi (dari lockfile, jangan nebak):
- Next.js `16.5.3` (App Router, Turbopack), React `^19.3.1`, TypeScript `5.9.3`
- Tailwind CSS `^4.3.5`, `@fontsource-variable/bricolage-grotesque` `5.3.2`, `@fontsource-variable/plus-jakarta-sans` `5.3.1` + self-hosted woff2 di `src/app/fonts/` (`playfair-display-latin-600.woff2` 23.2 KB khusus wordmark `Chronicles` & `/studio`, `preload: false`)
- GSAP `^3.15.1` + Lenis `1.3.32` (khusus Beranda/Profil; halaman kerja tetap bebas GSAP/Lenis)
- Database: Cloudflare D1 (SQLite) + `drizzle-orm` `0.45.4` + `drizzle-kit` `0.31.11` (migrasi di `drizzle/migrations/`, seed di `drizzle/seed.sql`) — **tanpa Supabase dan tanpa R2**
- Validasi & test: Zod `^4.6.7`, Vitest `^5.1.2`, Playwright `1.66.1`, ESLint `10.17.0`
- Target deploy: Cloudflare Workers Free Tier via `@opennextjs/cloudflare` `1.21.2` + `wrangler` `4.177.0` (`wrangler.jsonc`, `open-next.config.ts`, flag `nodejs_compat`, `images.unoptimized: true`)
- Produksi live: **`https://chronicles.dpmcwe.workers.dev`** (Worker: `chronicles`, D1: `portal-dpm-db` / `1424e18f-17de-49cb-8f9f-b6c0bca5e15f` `APAC-SIN`, deploy via `.github/workflows/deploy-cloudflare.yml`)
Command: install=`pnpm install` | dev=`pnpm dev` | lint=`pnpm lint` | typecheck=`pnpm typecheck` | test=`pnpm test` (E2E: `pnpm test:e2e`) | build=`pnpm build` (budget: `pnpm check:budget`, Cloudflare: `pnpm cf:build`)
Struktur folder penting:
- `src/app/` — route publik (`/`, `/profil`, `/regulasi`, `/aspirasi`, `/rapor`, `/riset`, `/agenda`, `/pemira`, `/bantuan`, `/studio`), `/admin/*`, dan `/api/*`
- `src/components/` — komponen UI per domain (`admin`, `agenda`, `aspirasi`, `botanical`, `home`, `layout`, `profil`, `rapor`, `regulasi`, `ui`)
- `src/db/` — skema Drizzle (`schema.ts`, 21 tabel SQLite) & helper koneksi D1 (`index.ts`)
- `src/lib/` — auth/session cookie D1 (`auth.ts`, `password.ts`, `admin-api.ts`, `audit.ts`), crypto (`crypto.ts`), integrasi Smart Pemira (`pemira.ts`), rate-limit D1 (`rate-limit.ts`), validasi Zod & URL (`validation.ts`, `validation-url.ts`), mappers (`mappers.ts`), query tiket (`queries/tickets.ts`), botanical engine (`src/lib/botanical/{palettes,engine,export}.ts`), unit test (`__tests__/{core,security,pemira}.test.ts`)
- `src/proxy.ts` — cek keberadaan cookie `pc_admin_session` di `/admin/:path*` (validasi penuh tetap di `requireAdmin()`)
- `drizzle/` — migrasi SQLite (`migrations/0000_*.sql`) dan seed baseline (`seed.sql`)
- `README.md`, `docs/RUNBOOK.md`, `docs/pakta-integritas-draf.md`, `docs/policy-brief-musma-2026.md`, `docs/spec-d1.md`, `DESIGN.md`, `PRD.md`, `UX-HEURISTICS.md`
Konvensi kode (pola yang udah ada, contoh error handling):
- Komponen UI & komentar Bahasa Indonesia; identifier kode Bahasa Inggris.
- Auth admin pakai cookie `pc_admin_session` (`HttpOnly; SameSite=Lax; Secure` di produksi) + SHA-256 hash di `admin_sessions` + password PBKDF2-SHA256 (Web Crypto, 100k iterasi). Otorisasi wajib dicek eksplisit via `requireAdmin()` / `requireApiAdmin()`.
- Rate limit IP memprioritaskan `cf-connecting-ip`, lalu `x-forwarded-for`, lalu `x-real-ip`.
- Halaman kerja (`/regulasi`, `/aspirasi`, `/rapor`, `/riset`, `/agenda`, `/pemira`) tidak boleh memuat GSAP/Lenis (`scripts/check-bundle-budget.mjs`).
Keputusan penting (dan alasannya):
- Migrasi penuh ke Cloudflare D1 + Drizzle ORM tanpa R2 (100% gratis, tanpa kartu kredit). Foto aspirasi privat dikompres (<= 1.5 MB) sebagai `BLOB` di D1 (`aspiration_attachments`); dokumen PDF & foto profil memakai tautan `https://` tervalidasi (mis. Google Drive resmi DPM).
- `images.unoptimized: true` di `next.config.ts` karena optimasi gambar bawaan Next.js tidak gratis di Cloudflare Workers.
- `@opennextjs/cloudflare` dipilih dibanding `@cloudflare/next-on-pages` (deprecated). Build OpenNext di Windows terkena limit symlink `EPERM`, sehingga `cf:build` / `cf:deploy` dijalankan di WSL2 atau GitHub Actions Linux.
Jangan disentuh (salin juga ke JANGAN.md):
- (belum ada; pantau `src/app/regulasi/[id]/opengraph-image.tsx` saat tes build OpenNext karena batas CPU 10 ms Free Tier)
Standar desain project ini (one-liner, rujuk kit-ui): Palet Linen (`#F1EBE0`) + Field (`#22301F`) + Poppy (`#D9472B` / `#A8341F`) + Warm Ink (`#1E1B18`), tipografi hangat (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Playfair Display` 600 khusus wordmark `Chronicles` & `/studio`), tanpa gradien/shadow berat, mengikuti `UX-HEURISTICS.md`.
Risiko security spesifik project ini (input mana, data apa, siapa user-nya):
- Form publik tanpa login (`/api/aspirations`, `/api/consultations`, `/api/selegtif`, `/api/admin/login`) rawan spam -> wajib rate limit D1 (`cf-connecting-ip`), validasi Zod, dan validasi MIME/ukuran lampiran foto (`<= 1.5 MB`).
- Data sensitif `reporter_vault` (NIM terenkripsi AES-256-GCM), `site_settings.leadership_private` (NIM pengurus khusus `superadmin`), dan `NIM_HASH_SECRET` / `VAULT_ENCRYPTION_KEY` -> hanya server-side, akses vault wajib alasan & tercatat di audit log, nol NIM mentah di git.
- Tautan eksternal dokumen admin (`pdfUrl`, `academicPaperUrl`, `draftUrl`, `photoUrl`) -> wajib skema `https://` (`httpsDocumentUrlSchema` / `optionalHttpsDocumentUrlSchema`).
- User admin (`superadmin`, `editor` per scope, `bk_viewer`) -> wajib cek session & scope eksplisit di setiap route admin (pengganti RLS).
