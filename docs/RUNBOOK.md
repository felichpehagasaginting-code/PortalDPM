# Runbook Operasional — Portal Parlemen Aksara

Dokumen ini disiapkan untuk Dewan Inti, Badan TI & PDD, serta **minimal 2 admin cadangan lintas angkatan** agar portal tetap berjalan normal selama masa PKL 6 bulan.

## 1. Peran & Pembagian Akses (`/admin`)

1. **`superadmin` (Ketua Umum + min. 2 admin cadangan):** Mengelola akun & scope admin, mengimpor daftar NIM mahasiswa aktif, mengubah metadata profil/foto DPM, serta mengakses seluruh modul.
2. **`editor` (per scope):**
   - `jdih`: Unggah dan ubah status regulasi JDIH + arsip risalah sidang (target ≤ H+3).
   - `legislasi`: Kelola 4 RUU PROLEGMAS, unggah Naskah Akademik/Draf, buka uji publik 7 hari, baca masukan pasal.
   - `aspirasi`: Kelola tiket aspirasi (target respon awal ≤ 48 jam), isi catatan tindak lanjut, akses brankas identitas (wajib isi alasan, otomatis masuk audit log).
   - `kpi`: Input skor KPI program kerja ormawa (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%).
3. **`bk_viewer` (Badan Kehormatan — Badan TI & PDD, PSDO, Kestari):** Akses baca-saja ke `Audit Log Permanen` (`/admin/audit`) untuk pengawasan etik.

## 2. Pengisian Awal Setelah Deploy Supabase

1. Jalankan migrasi SQL di folder `supabase/migrations/`:
   - `0001_mvp_schema.sql`
   - `0002_seed_baseline.sql`
2. Buat akun admin pertama di **Supabase Auth → Users**, lalu masukkan baris di tabel `public.admin_profiles` dengan `role = 'superadmin'`.
3. Masuk ke `/admin/mahasiswa`:
   - Tempel daftar NIM mahasiswa aktif (9 digit) untuk di-hash dan disimpan ke `active_students`.
   - Aktifkan atau nonaktifkan mode whitelist ketat sesuai kesiapan daftar NIM.
4. Masuk ke `/admin/profil`:
   - Unggah foto resmi DPM (WebP, disarankan < 100 KB).
   - Lengkapi nama Wakil Ketua Umum I bila sudah ditetapkan dan jadwal sidang terdekat.

## 3. Penjagaan Bus Factor & Keamanan

- **Jangan pernah** membagikan `SUPABASE_SERVICE_ROLE_KEY`, `NIM_HASH_SECRET`, atau `VAULT_ENCRYPTION_KEY` di repositori publik atau grup chat. Simpan di Environment Variables Vercel.
- Pastikan minimal **2 orang berbeda angkatan** memegang akun `superadmin` dan akses organisasi Vercel + Supabase sebelum periode PKL dimulai.
- Sebelum merotasi `NIM_HASH_SECRET`, ingat bahwa seluruh `nim_hash` pada `active_students` perlu diimpor ulang agar pencocokan tetap konsisten.
