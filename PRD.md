# PRD.md — Portal Parlemen Chronicles

**Produk:** Portal digital DPM Politeknik Kelapa Sawit Citra Widya Edukasi, periode 2026–2027
**Versi:** 2.2 (*Parlemen Chronicles* + production hardening Wave A–D + hub `/pemira` tersinkron dengan Smart Pemira)
**Pemilik:** Dewan Inti dan Badan TI & PDD
**Target MVP:** akhir Bulan 2 kepengurusan (Quick Win 1)

Prinsip versi ini: **bangun yang perlu, tunda yang bisa menunggu.** Versi 1.0 punya 8 modul dan 8 peran admin. Versi ini memangkas sampai yang benar-benar menjawab masalah di Grand Design, supaya bisa dirawat oleh admin cadangan saat pengurus PKL.

---

## 1. Masalah dan tujuan

### Masalah (dari baseline Grand Design, Bab I.5.1)

1. Produk hukum dan risalah sidang tersebar manual, tanpa repositori publik.
2. Penilaian LPJ ormawa belum memakai rubrik kuantitatif yang terbuka.
3. Isu sensitif (asrama, beasiswa BPDPKS, K3 dan uang saku PKL) belum punya kanal aman dengan SLA jelas.
4. Sistem bergantung pada satu operator teknis (bus factor) dan siklus PKL 6 bulan di luar pulau.

### Tujuan produk

Satu portal yang:

1. Memperkenalkan DPM dan membuatnya mudah dipercaya (profil, struktur, Pakta Integritas).
2. Menyimpan dan menampilkan regulasi serta risalah (JDIH) dan memperlihatkan proses legislasi.
3. Menerima aspirasi dengan aman, dengan nomor tiket dan pelacakan status.
4. Mempublikasikan rapor KPI ormawa (fase 2).
5. Terasa premium dan menyenangkan dibuka, di ponsel maupun laptop (lihat DESIGN.md).

---

## 2. Pengguna

| Pengguna | Konteks | Yang paling mereka butuhkan |
| :-- | :-- | :-- |
| Mahasiswa kampus (5 prodi) | Banyak di lab dan kebun, tinggal di asrama | Cari dan unduh aturan, melapor masalah, tahu apa yang DPM kerjakan |
| Mahasiswa PKL | Sinyal 2G/3G di kebun luar pulau | Melapor K3, barak, uang saku dengan ringan dan anonim |
| Pengurus ormawa | BEM, 5 HIMA, UKM | Lihat aturan, rapor KPI, kirim masukan uji publik |
| Admin DPM | Sekjen, komisi, Badan TI | Unggah dokumen dan balas tiket tanpa menyentuh kode |
| Direktorat | Wadir III dan pimpinan | Memverifikasi produk hukum dan membaca Policy Brief |

Prioritas desain: mahasiswa kampus dan mahasiswa PKL. Yang lain mengikuti.

---

## 3. Cakupan

### Fase 1, MVP (selesai akhir Bulan 2)

| Modul | Isi |
| :-- | :-- |
| Beranda | Cerita scroll interaktif, empat angka transparansi, sorotan uji publik |
| Profil | Visi, misi, nilai, struktur, Pakta Integritas, kontak |
| Regulasi (JDIH) | Daftar, filter hierarki, pencarian, unduh PDF, arsip risalah, status PROLEGMAS, form uji publik |
| Aspirasi | Form, anonimitas terverifikasi NIM, kode tiket, pelacak status, draf luring |
| Admin | Login, unggah dokumen, kelola tiket, kelola status RUU |

### Fase 2 (Bulan 3–4, sebelum Sidang Evaluasi Triwulan I)

| Modul | Isi |
| :-- | :-- |
| Rapor KPI | Skor program kerja BEM dan 5 HIMA, empat bobot, penanda 65%, arsip audit triwulanan, laporan keuangan bulanan |
| Riset | Info survei SKMA (3 klaster), Policy Brief, pelacak respons Direktorat |
| Agenda | Daftar jadwal sidang, RKD, kegiatan ormawa, dan halaman SELEGTIF CWE (info dan pendaftaran) |

### Di luar cakupan

- **E-voting Pemira.** Sesuai Grand Design Bab II.5.1, pemungutan suara Smart Pemira tetap dikelola KPUM independen (Vercel + Turso). Portal Chronicles hanya menyediakan halaman hub **`/pemira`** yang membaca status live publik (`GET /api/public/portal` — buka/tutup, freeze, pleno, partisipasi, daftar paslon **tanpa angka perolehan suara**), info regulasi Pemira, dan tautan keluar ke bilik suara, cek struk, serta verifikasi Berita Acara.
- **Akuntansi atau ERP.** Laporan keuangan cukup berupa ringkasan bulanan (PDF atau tabel).
- **Mode gelap, multi-bahasa, aplikasi mobile, notifikasi push.** Tidak di dua fase ini.
- **Service worker dan PWA penuh.** Cukup draf luring di `localStorage` (lihat F4.4).

---

## 4. Kebutuhan fungsional

### Beranda

- **F1.1** Hero dengan identitas Parlemen Chronicles periode 2027 dan aksi: "Cari regulasi", "Sampaikan aspirasi", dan "Studio Chronicles".
- **F1.2** Empat angka dari database: jumlah regulasi aktif, RUU disahkan dari target 4, persentase aspirasi dibalas ≤ 48 jam, rata-rata skor KPI. Jika data kosong tampilkan "Belum ada data".
- **F1.3** Sorotan: RUU yang sedang uji publik (dengan sisa hari), tiga dokumen terbaru, jadwal sidang terdekat.
- **F1.4** Pengalaman scroll sesuai DESIGN.md Bagian 6: manifesto (pin), lima misi (pin + horizontal), alur legislasi (pin), struktur, CTA aspirasi, footer terungkap.

### Profil

- **F2.1** Filosofi Chronicles, visi, lima misi, empat nilai perjuangan.
- **F2.2** Struktur: Dewan Inti (Ketua Umum, Waketum I, Waketum II — tanpa menampilkan NIM di publik; Ketua Komisi/Badan/anggota menyusul pasca *open recruitment*), tiga komisi, dan **Badan Kehormatan** yang terdiri dari tiga badan kelengkapan (**Badan TI & PDD**, **Badan PSDO**, dan **Badan Kestari**).
- **F2.3** Enam butir Pakta Integritas resmi (termasuk pengawalan Tiga Tuntutan Reformasi Tata Kelola Kemahasiswaan hasil Musma 23 Desember 2026), alamat sekretariat (Jl. Gapura No. 8, Kp. Rawa Banteng, Cibuntu, Bekasi, Jawa Barat 17520), email `dpmpoltekcwe@gmail.com`, Instagram `@dpm.poltekcwe`.

### Regulasi (JDIH)

- **F3.1** Filter lima hierarki: AD/ART, TAP DPM, UU Mahasiswa, Per-DPM, Keputusan Ketua Umum.
- **F3.2** Pencarian teks pada judul, nomor, dan ringkasan. Filter tahun dan status (Berlaku, Diubah, Dicabut). Tombol "Unduh PDF" dan "Buka di tab baru". Tidak ada penampil PDF tertanam (hemat kuota).
- **F3.3** Halaman PROLEGMAS: empat RUU prioritas (Advokasi dan Perlindungan PKL, Tata Kelola Ormawa, Keterbukaan Informasi dan Audit Anggaran, Pemira Digital) dengan tahap 1–5.
- **F3.4** Saat sebuah RUU di tahap uji publik, tampil form "Kirim masukan pasal" (NIM, nomor pasal, usulan redaksi). Form menutup otomatis setelah 7 hari kalender.
- **F3.5** Arsip risalah sidang dengan penanda tepat waktu (diunggah ≤ H+3).

### Aspirasi

- **F4.1** Kategori: fasilitas praktikum, asrama, beasiswa BPDPKS, K3 / barak / uang saku PKL, kinerja ormawa, lainnya. Lampiran foto dikompres adaptif di perangkat (≤ 1,45 MB, guard server 1,5 MB) dan disimpan sebagai `BLOB` privat di D1.
- **F4.2** NIM wajib untuk mencegah spam. Jika pelapor memilih anonim, sistem menyimpan hash NIM (HMAC-SHA256) di tabel aspirasi, dan NIM terenkripsi AES-256-GCM di tabel terpisah `reporter_vault` yang hanya bisa dibaca admin `aspirasi`/Dewan Inti dengan alasan wajib (masuk audit log). Identitas tidak pernah dibuka ke pihak terlapor.
- **F4.3** Kode tiket `ASP-YYYY-XXXX-RRR` (3 karakter acak anti-enumerasi, kompatibel dengan kode lama `ASP-YYYY-XXXX`). Pelacak publik tanpa login dengan rate limit `25/5 menit` dan status: Diterima, Diverifikasi (target ≤ 48 jam), Diproses, Selesai.
- **F4.4** Draf form aspirasi dan masukan pasal PROLEGMAS disimpan otomatis di `localStorage` perangkat. Saat daring kembali, pengguna melihat pita "Draf belum terkirim" dengan tombol kirim.
- **F4.5** Pembatasan laju (rate limit D1) dan dukungan opsional Cloudflare Turnstile pada form aspirasi, uji publik, SELEGTIF, dan login admin (kuota Wi-Fi kampus `30/jam` IP + `3–6/jam` per hash NIM saat Turnstile aktif).
- **F4.6** Operasional & keandalan produksi: checklist go-live di `/admin`, ganti sandi mandiri (`/admin/akun`) + reset sandi & guard *last-superadmin*, siklus angkatan NIM (`/admin/mahasiswa`), konfirmasi hapus aksesibel, security headers + verifikasi same-origin CSRF, `/api/health`, notifikasi email tanpa PII (Apps Script + SLA ≤ 12 jam cron), dan backup D1 terenkripsi harian.

### Rapor KPI (fase 2)

- **F5.1** Kartu skor per program kerja dengan empat bobot: GBHPK 25%, Anggaran 30%, Partisipasi 25% (kehadiran ≥ 70%, kepuasan ≥ 3,25/4,00), Administrasi 20% (proposal ≥ H-14, LPJ ≤ H+14).
- **F5.2** Skor akhir dihitung otomatis. ≥ 65 = Lulus. < 65 = Perlu pembinaan, dengan catatan Komisi II.
- **F5.3** Unduhan empat laporan audit triwulanan dan laporan keuangan bulanan DPM.

### Riset dan Agenda (fase 2)

- **F6.1** Halaman SKMA: jadwal gelombang I (Bulan 4) dan II (Bulan 10), persentase partisipasi per prodi (target ≥ 60%), tautan survei.
- **F6.2** Repositori Policy Brief dan daftar poin rekomendasi dengan status respons Direktorat (target ≥ 75%).
- **F7.1** Agenda terpadu dalam bentuk daftar kronologis. Sidang ramah praktikum ditandai.
- **F7.2** Halaman SELEGTIF CWE: kurikulum, kuota per prodi, form pendaftaran (target ≥ 40 lulusan).

### Admin

Tiga peran, dengan cakupan (scope) per orang. Lebih sederhana daripada delapan peran terpisah.

| Peran | Hak |
| :-- | :-- |
| `superadmin` | Kelola pengguna, backup, konfigurasi. Dipegang Ketua Umum dan minimal 2 admin cadangan lintas angkatan |
| `editor` | Mengelola konten sesuai scope yang diberikan: `jdih` (Sekjen), `legislasi` (Komisi I), `kpi` (Komisi II), `aspirasi` (Komisi III), `keuangan` (Bendum), `kader` (PSDO) |
| `bk_viewer` | Membaca *audit log* penuh untuk pengawasan etik oleh Badan Kehormatan (Badan TI & PDD, PSDO, Kestari) |

- **F8.1** Semua perubahan dokumen, skor KPI, dan akses data pelapor tercatat di *audit log* permanen.
- **F8.2** Unggah PDF lewat form, tanpa menyentuh kode.

---

## 5. Pengalaman pengguna

Seluruh spesifikasi visual dan motion ada di **DESIGN.md**. Ringkasan yang mengikat produk:

1. Beranda memakai Lenis + GSAP: parallax, tiga pin, satu horizontal scroll. Halaman kerja (Regulasi, Aspirasi, Rapor) tanpa pin dan tanpa Lenis.
2. Mobile mendapat pengalaman yang sama dengan parameter berbeda.
3. Mode hemat otomatis aktif pada `prefers-reduced-motion`, `saveData`, atau koneksi 2G. Semua konten tetap terbaca tanpa JavaScript.
4. Aspirasi harus bisa diselesaikan di jaringan Slow 3G.

---

## 6. Arsitektur

### Tumpukan teknologi

| Lapisan | Pilihan | Alasan |
| :-- | :-- | :-- |
| Framework | Next.js (App Router) + TypeScript | Halaman statis cepat, satu repo untuk web dan admin |
| Gaya | Tailwind CSS dengan token dari DESIGN.md | Token warna dan huruf didefinisikan sekali |
| Animasi | `gsap` (+ ScrollTrigger) dan `lenis`, dimuat dinamis | Hanya di Beranda dan Profil |
| Database & auth | Cloudflare D1 (SQLite) + Drizzle ORM + session cookie PBKDF2-SHA256 | Gratis tanpa auto-pause, tanpa Supabase & tanpa R2 |
| File dokumen | Google Drive resmi DPM (tautan `https://`) + foto aspirasi privat sebagai `BLOB` D1 (≤ 1,5 MB) | Tanpa kartu kredit / tanpa R2 |
| Hosting | Cloudflare Workers (`chronicles`) via OpenNext + GitHub Actions | Edge global, gratis 100.000 request/hari |

Firebase tidak dipakai agar admin cadangan hanya perlu mempelajari satu sistem. SmartPemira tetap sistem terpisah.

### Tabel inti

| Tabel | Kolom utama |
| :-- | :-- |
| `regulations` | `id`, `level (1..5)`, `doc_number`, `title`, `summary`, `status`, `enacted_at`, `published_at`, `pdf_url` |
| `bills` | `id`, `title`, `stage (1..5)`, `academic_paper_url`, `draft_url`, `consult_start`, `consult_end` |
| `consultations` | `id`, `bill_id`, `nim_hash`, `prodi`, `article_ref`, `feedback`, `created_at` |
| `minutes` | `id`, `type`, `title`, `meeting_date`, `published_at`, `pdf_url` |
| `aspirations` | `id`, `ticket_code`, `category`, `description`, `attachment_url`, `is_anonymous`, `status`, `sla_deadline_at`, `first_response_at`, `resolution_note`, `created_at` |
| `reporter_vault` | `aspiration_id`, `nim_encrypted`, `contact_encrypted`. RLS khusus Dewan Inti dan Komisi III |
| `kpi_scores` | `id`, `ormawa`, `program`, `quarter`, skor empat bobot, `total` (kolom terhitung), `flag`, `note` |
| `audit_logs` | `id`, `actor_id`, `role`, `action`, `table`, `row_id`, `at` |

Tabel fase 2 lain (`events`, `policy_briefs`, `skma_waves`, `selegtif_registrations`) ditambahkan saat fase 2 dimulai.

---

## 7. Persyaratan non-fungsional

| Area | Target |
| :-- | :-- |
| Performa | Lighthouse mobile ≥ 90, FCP < 1,5 detik di Slow 3G, CLS < 0,05 |
| Ukuran JS awal | Beranda ≤ 180 KB gzip, halaman kerja ≤ 130 KB gzip |
| Keamanan | HTTPS, rate limit, sanitasi input dan unggahan, RLS di semua tabel sensitif, audit log permanen |
| Ketersediaan | Uptime 99,5%, backup database harian |
| Keterawatan | Runbook operasional di repositori GitHub, dua admin cadangan lintas angkatan aktif |
| Aksesibilitas | Kontras 4,5:1, navigasi keyboard, target sentuh ≥ 44px, `prefers-reduced-motion` dihormati |

---

## 8. Metrik keberhasilan

Mengacu pada KPI kelembagaan Grand Design Bab II.9.2:

1. 100% regulasi dan risalah terunggah ≤ H+3.
2. 100% tiket aspirasi mendapat respons awal ≤ 2×24 jam, dan 100% pelapor bisa melihat statusnya.
3. 100% program kerja BEM dan HIMA punya kartu skor KPI pada empat evaluasi triwulanan.
4. Partisipasi SKMA ≥ 60% dan 100% RUU melewati uji publik 7 hari di portal.
5. Minimal dua admin cadangan memperbarui konten tanpa hambatan selama masa PKL.

Metrik pengalaman (tambahan):

6. Rata-rata waktu di Beranda lebih dari 60 detik pada pekan pertama.
7. Setidaknya 70% pengunjung Beranda menggulir sampai bagian Aspirasi.
8. Tidak ada keluhan "web patah-patah" di aspirasi yang masuk dalam bulan pertama.

---

## 9. Risiko

| Risiko | Dampak | Mitigasi |
| :-- | :-- | :-- |
| Animasi berat di ponsel kelas bawah | Web terasa lambat, justru mengecewakan | Mode hemat otomatis, anggaran JS, uji di ponsel lama sebelum rilis |
| Pin dan horizontal scroll rusak saat ukuran layar berubah | Layout melompat | `invalidateOnRefresh`, `ignoreMobileResize`, `100svh`, uji rotasi layar |
| Admin utama PKL | Konten tidak diperbarui | Dua admin cadangan, runbook, tiga peran sederhana |
| Pelapor takut identitas bocor | Aspirasi sensitif tidak masuk | Kotak jaminan di form, RLS, audit log, hash NIM |
| Jadwal MVP terlalu padat dengan animasi | Terlambat dari Quick Win 1 | Bangun halaman kerja dahulu, animasi Beranda dikerjakan paralel dan boleh menyusul tanpa memblokir rilis |

---

## 10. Data yang perlu dicek sebelum go-live

Saya menemukan beberapa ketidakkonsistenan di PDF Grand Design yang akan muncul di halaman Profil. Putuskan versi yang benar sebelum konten dimasukkan:

1. **Nama Wakil Ketua Umum I.** Sampul, tabel struktur, dan tanda tangan Pakta menulis *Anwar Efendi Manalu*. Halaman 12 dan 25 menulis *Kelvin* / *Kelvin Anastra Amrullah*.
2. **Angkatan Wakil Ketua Umum I.** Teks halaman 8 dan 11 menyebut angkatan 2025, sementara NIM `202611015` dan tabel struktur menyebut angkatan 2026.
3. **Program studi Wakil Ketua Umum I.** Sampul menulis "D3 BD", tabel struktur menulis "D3 Budidaya Perkebunan". Pilih satu penulisan resmi.
4. **Periode kepengurusan.** Sampul menulis "2027" di baris Periode Kepengurusan, sedangkan judul dan isi menulis 2026–2027.

---

## 11. Pertanyaan terbuka

1. Apakah ada foto asli DPM (sidang, RKD, kegiatan) yang boleh dipakai di Profil? Jika tidak, Profil tampil tanpa foto.
2. Siapa pemegang domain dan akun Cloudflare/GitHub (minimal 2 admin cadangan lintas angkatan) agar tidak bergantung pada satu orang?
3. Daftar NIM mahasiswa aktif untuk validasi diperoleh dari siapa, dan seberapa sering diperbarui?
4. Apakah angka target (misalnya 4 RUU) dipakai sebagai penyebut di hero sebelum ada RUU yang disahkan?
