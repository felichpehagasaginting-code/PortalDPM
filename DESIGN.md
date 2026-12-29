# DESIGN.md — Parlemen Chronicles

Portal DPM Politeknik Kelapa Sawit Citra Widya Edukasi, periode 2026–2027.
Versi 2.2 (Penyelarasan ekosistem **Parlemen Chronicles × Smart Pemira**, hub `/pemira`, palet Linen + Field + Poppy terpadu).

Dokumen ini dibaca oleh developer dan AI coding agent. Kalau ada konflik antara dokumen ini dan insting default, **dokumen ini menang**.

## Pembaruan v2.2 (Sinkronisasi Ekosistem Smart Pemira)

- **Sistem desain bersama:** **Smart Pemira** (`smart-pemira-poltek-cwe.vercel.app`) memakai palet **Linen (`#F1EBE0`) + Field (`#22301F`) + Poppy (`#D9472B`/`#A8341F`)** dan 3 font *self-hosted* yang sama (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Playfair Display 600`), ditambah `<BotanicalSprig />` & `<ChroniclesBrandMark />`.
- **Elevasi hibrida:** halaman kerja/operator/publik memakai gaya *flat editorial* (`1px` border, tanpa shadow); khusus bilik suara `/pemilih` di Smart Pemira memakai `border-[1.5px]` + `shadow-[2px_2px_0]` ringan untuk kejelasan tekan di layar ponsel.
- **Aturan kontras Poppy:** teks gelap `#1E1B18` di atas `#D9472B` hanya `3.99:1` (gagal AA), sehingga tombol/teks merah-poppy wajib memakai `#A8341F` (`5.57:1` di Linen, `5.87:1` dengan teks `#F6F1E6`).
- **Hub `/pemira`:** halaman kerja tenang (tanpa GSAP/Lenis, budget ≤ 25 KB app JS) yang menampilkan status live Smart Pemira secara *read-only* tanpa angka perolehan suara.

## Pembaruan v2.1 (Chronicles & Botanical Typography)

- **Identitas resmi:** `Parlemen Chronicles` (header, metadata, OG image, admin nav, bantuan, tagar `#ParlemenChronicles`), wordmark visual **`chronicles`** huruf kecil di Hero Beranda, Footer, dan `/studio`.
- **Palet terpadu (Linen + Field, seluruh portal):**
  - **Utama (Linen):** `--kertas` `#F1EBE0`, `--lembar` `#FBF7F0`, `--garis` `#D7CEC0`, `--tinta` `#1E1B18` (14.45:1), `--redam` `#554E45` (6.91:1), `--butter-daun` `#5E6B4E` (4.80:1).
  - **Section gelap (Field):** `--pelepah` `#22301F`, teks `#F6F1E6` (12.34:1), penanda peringatan `#FFAB85` (7.56:1).
  - **Aksen poppy:** `--buah` `#D9472B` (grafis/bunga), `--buah-teks` `#A8341F` (teks/CTA, kontras 5.57:1 di atas Linen & 5.87:1 dengan teks `#F6F1E6`).
  - **Bonus `/studio`:** 10 palet tetap tersedia (default **Linen**, **Butter `#F6E7B8`** tetap tersedia untuk poster/kampanye).
- **Font wordmark tambahan:** `Playfair Display` 600 Latin woff2 (`23.2 KB`, `preload: false`, `--font-serif`) khusus untuk wordmark/canvas `chronicles` dan `/studio`. Judul lain dan teks isi tetap `Bricolage Grotesque` + `Plus Jakarta Sans` (tanpa font mono).
- **Aksen botani ringan:** Halaman dalam memakai `<BotanicalSprig />` inline SVG statis (0 JS runtime). Footer memakai `<ChroniclesFooterMark />` 1 frame statis (tanpa loop animasi).

---

## 0. Kenapa dibuat ulang

| Versi lama | Masalah | Versi ini |
| :-- | :-- | :-- |
| Kertas krem + serif + garis tipis + radius 0 | Itu tampilan "editorial AI" yang sekarang ada di mana-mana | Kertas abu-hijau dingin, satu aksen buah sawit, huruf grotesk besar |
| Banyak label kapital + JetBrains Mono di mana-mana | Terasa seperti template dashboard | Tanpa label kapital, tanpa font mono |
| Hampir tanpa motion (maks 250ms, tanpa parallax) | Bertentangan dengan tujuan baru: web yang bikin kagum | Motion jadi bagian inti: Lenis + GSAP, parallax, pinned, horizontal scroll |
| Utility strip, badge 5 gaya, kartu KPI 4 bar, banyak komponen | Terlalu banyak yang dirancang di muka | Sedikit komponen, tiap komponen punya satu tugas |

---

## 1. Prinsip

1. **Satu momen memorable.** Beranda adalah cerita yang di-scroll. Halaman lain (regulasi, aspirasi, rapor) sengaja tenang dan cepat.
2. **Huruf adalah visual utamanya.** Nama "Chronicles" merepresentasikan catatan terbuka suara mahasiswa. Hero menampilkan tipografi botani `Chronicles` (Playfair Display 600 dengan animasi ketik lembut, bunga poppy, dan kupu-kupu) di atas palet hangat **Linen (`#F1EBE0`) + Field (`#22301F`) + Poppy (`#D9472B` / `#A8341F`)**.
3. **Gerak punya alasan.** Setiap animasi harus menunjukkan sesuatu: urutan, progres, atau perubahan. Kalau cuma pemanis, buang.
4. **Minimalis, bukan kosong.** Maksimal 3 warna yang terlihat dalam satu layar. Tidak ada bayangan, gradien, glassmorphism, atau blob.
5. **Tetap bisa dipakai di sinyal jelek.** Mahasiswa PKL di kebun memakai 2G/3G. Semua konten terbaca tanpa JS dan tanpa animasi.

### Larangan keras

- Gradien ungu-biru, mesh gradient, glow, glassmorphism, drop shadow.
- Ikon sparkle, ilustrasi 3D, blob abstrak, foto stok.
- Semua section masuk dengan "fade + slide up" yang sama. Pakai pola motion di Bagian 5 saja.
- Efek kursor custom, preloader panjang, transisi halaman lebih dari 200ms.
- Scroll-jacking yang menahan pengguna lebih dari satu layar tanpa alasan. Pinned section hanya di 3 tempat yang ditentukan di Bagian 6.
- Label kapital yang di-tracking di atas setiap judul, daftar meta dengan titik tengah (A · B · C), tanda panah (→) di setiap tautan, penomoran 01/02/03 untuk konten yang bukan urutan.
- Menonjolkan satu kata di judul dengan warna atau italic.

---

## 2. Warna

Enam token. Tidak ada token lain. Tidak ada mode gelap di MVP (satu section gelap di Beranda sudah cukup).

| Token | Hex | Dipakai untuk |
| :-- | :-- | :-- |
| `--kertas` | `#EEF1EB` | Latar utama. Abu-hijau pucat yang dingin, bukan krem |
| `--tinta` | `#14211A` | Teks utama, garis tegas |
| `--pelepah` | `#0F3B2A` | Hijau pelepah sawit. Section gelap, tombol utama, tautan aktif |
| `--buah` | `#E8541A` | Oranye buah sawit matang. **Satu-satunya aksen.** Tombol aspirasi, penanda ambang 65%, status uji publik |
| `--redam` | `#5B6A61` | Teks sekunder, caption, placeholder |
| `--garis` | `#D3D9CE` | Pemisah 1px, border input |

Token turunan (boleh dipakai, bukan warna baru):

| Token | Hex | Catatan |
| :-- | :-- | :-- |
| `--lembar` | `#F8F9F5` | Permukaan form dan baris tabel, sedikit lebih terang dari kertas |
| `--buah-teks` | `#B83E0C` | Oranye versi gelap untuk **teks** di atas kertas (kontras 5:1) |
| `--lulus` | `#1E7A4A` | Status lulus / selesai |
| `--gagal` | `#A32A2A` | Status di bawah 65% / dicabut |

Aturan pakai:

- Proporsi tiap layar kira-kira: kertas 70%, tinta/pelepah 25%, buah maksimal 5%.
- `--buah` sebagai latar boleh dipakai di **satu** blok besar (CTA aspirasi di Beranda). Teks di atasnya memakai `--tinta`.
- Teks oranye di atas kertas wajib `--buah-teks`, bukan `--buah`.
- Emas dan oranye-merah pada logo DPM hanya muncul di dalam logo. Jangan dijadikan warna UI.
- Tidak ada gradien. Perubahan warna antar section dilakukan dengan transisi warna latar saat scroll (lihat Bagian 6).

---

## 3. Tipografi

Dua keluarga huruf, jelas berbeda karakter. Di-host sendiri (woff2, subset Latin), `font-display: swap`, hanya font display yang di-preload. Total target di bawah 90 KB.

| Peran | Font | Pemakaian |
| :-- | :-- | :-- |
| Display | **Bricolage Grotesque** (variabel, sumbu `wdth` dan `wght`) | Hero, judul section, angka besar |
| Teks | **Plus Jakarta Sans** (variabel) | Navigasi, paragraf, form, tabel, tombol |

Tidak ada font mono. Angka di tabel dan counter memakai `font-variant-numeric: tabular-nums`, nomor regulasi memakai Plus Jakarta Sans 500.

### Skala

| Level | Ukuran | Line-height | Gaya |
| :-- | :-- | :-- | :-- |
| Hero | `clamp(3.75rem, 15vw, 14rem)` | 0.88 | Bricolage 800, `wdth` 80, letter-spacing `-0.04em` |
| H1 halaman dalam | `clamp(2.5rem, 6vw, 5rem)` | 1.0 | Bricolage 700, `-0.03em` |
| H2 | `clamp(2rem, 4.5vw, 3.5rem)` | 1.05 | Bricolage 700, `-0.025em` |
| H3 | `1.25rem` | 1.3 | Plus Jakarta 600 |
| Isi | `1.0625rem` | 1.65 | Plus Jakarta 400, lebar baris maksimal `62ch` |
| Kecil | `0.875rem` | 1.5 | Plus Jakarta 500 |

Aturan:

- Semua judul memakai sentence case. Tidak ada teks kapital semua.
- Rata kiri di semua tempat. Tidak ada teks isi yang rata tengah atau rata kanan-kiri.
- Judul besar boleh memenuhi lebar layar. Itu bagian dari desainnya.

---

## 4. Tata letak

- Container maksimal `1360px`. Padding horizontal: `20px` mobile, `40px` tablet, `64px` desktop.
- Grid 12 kolom, gutter `24px`. Layout asimetris: judul di 5 kolom kiri, isi di 7 kolom kanan.
- Satuan spasi kelipatan `8px`. Jarak antar section: `clamp(96px, 14vw, 200px)`.
- Radius mengikuti ukuran elemen: kecil (tombol, input) `6px`, sedang (kartu, form) `12px`, besar (panel horizontal) `20px`. Jangan satu radius untuk semua.
- Kedalaman dibuat dengan blok warna dan garis 1px, tidak dengan bayangan.
- Tinggi layar penuh memakai `100svh`, bukan `100vh` (address bar mobile).
- Target sentuh minimal `44px`.

---

## 5. Sistem motion

### 5.1 Stack

| Paket | Fungsi |
| :-- | :-- |
| `lenis` | Smooth scroll di desktop |
| `gsap` + `ScrollTrigger` | Semua animasi berbasis scroll, pin, parallax, horizontal scroll |

Tidak ada library animasi lain. Tidak ada Framer Motion, tidak ada Locomotive. Transisi hover dan tombol memakai CSS.

GSAP dan Lenis di-import dinamis hanya di rute yang butuh (`/` dan `/profil`). Halaman `/aspirasi`, `/regulasi`, `/rapor` tidak memuat keduanya.

### 5.2 Setup (acuan implementasi)

```ts
// lib/motion.ts
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function initMotion() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // address bar mobile tidak memicu refresh

  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false, // di layar sentuh pakai scroll native, lebih responsif dan hemat baterai
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  document.fonts.ready.then(() => ScrollTrigger.refresh()); // ukuran berubah setelah font siap
  return lenis;
}
```

Di Next.js: jalankan di `useLayoutEffect` dalam `gsap.context()` dan panggil `ctx.revert()` + `lenis.destroy()` saat unmount, supaya pindah halaman tidak meninggalkan ScrollTrigger yatim.

### 5.3 Token motion

| Token | Nilai | Dipakai untuk |
| :-- | :-- | :-- |
| `--dur-mikro` | `150ms` | Hover, tekan tombol, fokus |
| `--dur-ui` | `250ms` | Buka menu, accordion, ganti tab |
| `--dur-reveal` | `0.8s` | Reveal berbasis scroll (GSAP) |
| `--ease-keluar` | `cubic-bezier(.16, 1, .3, 1)` | CSS. Setara `expo.out` di GSAP |
| Scrub | `scrub: true`, `ease: "none"` | Lenis sudah menghaluskan scroll, jangan dobel |

Aturan lama "maksimal 250ms" berlaku untuk **respons terhadap aksi pengguna** (klik, hover, buka menu). Reveal saat scroll boleh lebih lambat karena bukan menunggu pengguna.

### 5.4 Pola yang boleh dipakai

Hanya enam pola ini. Kalau butuh yang lain, tambahkan dulu ke dokumen ini.

| Pola | Cara kerja | Dipakai di |
| :-- | :-- | :-- |
| **Baris naik** | Teks dipecah per baris, tiap baris di dalam mask `overflow: hidden`, `yPercent: 110 → 0`, stagger `0.08s` | Hero, judul section |
| **Kata menyala** | Teks dipecah per kata, `opacity: 0.18 → 1` di-scrub oleh scroll | Manifesto |
| **Pin** | `pin: true` pada satu section selama scroll tertentu | Manifesto, Misi, Alur legislasi |
| **Horizontal scroll** | Pin section, track digeser `x` sepanjang lebar track | Lima misi |
| **Parallax** | Elemen bergerak dengan kecepatan beda lewat `data-speed` (0.8 = lebih lambat, 1.2 = lebih cepat) | Hero, panel misi, footer |
| **Hitung naik** | Angka naik dari 0 sekali saat masuk layar, `1.4s`, `power2.out` | Angka transparansi |

Pemecah teks: tulis fungsi 15 baris sendiri, jangan menambah plugin hanya untuk ini.

### 5.5 Mobile

Mobile mendapat pengalaman yang sama, bukan versi dipotong. Yang berbeda hanya parameter.

| Hal | Desktop (≥ 768px) | Mobile (< 768px) |
| :-- | :-- | :-- |
| Smooth scroll | Lenis aktif | Scroll native (Lenis `syncTouch: false`) |
| Pin dan horizontal scroll | Aktif | **Tetap aktif**, panel `84vw`, jarak scroll dikali 1.1 |
| Parallax | `data-speed` 0.8–1.2 | Dikurangi setengah (0.9–1.1) |
| Menu | Bar atas | Tombol menu, lembar penuh dengan tautan besar masuk bergantian `0.04s` |
| Alur legislasi | Judul di kiri, langkah di kanan | Dot progres di atas, satu langkah tampil bergantian |

Gunakan `gsap.matchMedia()` supaya animasi dibuat dan dibersihkan otomatis saat ukuran layar berubah.

```ts
const mm = gsap.matchMedia();
mm.add({ desktop: "(min-width: 768px)", mobile: "(max-width: 767px)" }, (ctx) => {
  const track = document.querySelector<HTMLElement>(".misi-track")!;
  const jarak = () => track.scrollWidth - window.innerWidth;
  const faktor = ctx.conditions!.mobile ? 1.1 : 1;

  gsap.to(track, {
    x: () => -jarak(),
    ease: "none",
    scrollTrigger: {
      trigger: ".misi",
      start: "top top",
      end: () => "+=" + jarak() * faktor,
      pin: true,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
});
```

### 5.6 Mode hemat (wajib)

Aktifkan mode hemat jika salah satu benar:

- `prefers-reduced-motion: reduce`
- `navigator.connection.saveData === true`
- `navigator.connection.effectiveType` adalah `slow-2g` atau `2g`

Di mode hemat: Lenis mati, tidak ada pin, tidak ada parallax. Horizontal scroll berubah jadi baris yang bisa digeser dengan jari (`overflow-x: auto`, `scroll-snap-type: x mandatory`). Angka langsung tampil tanpa hitung naik. Semua konten tetap terbaca.

Prinsip dasar: **konten terlihat secara default.** Keadaan awal animasi (misalnya `opacity: 0`) hanya diberikan lewat kelas `.js-anim` yang ditambahkan oleh JS. Kalau JS gagal dimuat, halaman tetap utuh.

---

## 6. Beranda sebagai cerita scroll

Hanya **tiga** section yang di-pin. Sisanya mengalir biasa.

```
 Navbar (sembunyi saat scroll turun, muncul saat scroll naik)
 ┌─ 1. Hero ──────────────────────────────────────────┐
 │  DPM Politeknik Kelapa Sawit Citra Widya Edukasi    │
 │                                                     │
 │  Parlemen                        ╱╲  pelepah sawit  │
 │  Chronicles (typing botani + poppy & kupu-kupu)     │
 │                                                     │
 │  Aturan kampus yang tertulis,    [Cari regulasi]    │
 │  terbuka, dan bisa dicek.        [Sampaikan aspirasi]│
 │  ───────────────────────────────────────────────    │
 │  Regulasi   RUU diproses   Aspirasi dibalas   Rata² │
 └─────────────────────────────────────────────────────┘
 ┌─ 2. Manifesto (PIN) ───────── latar kertas → pelepah ┐
 │  Visi, kata demi kata menyala saat di-scroll         │
 └──────────────────────────────────────────────────────┘
 ┌─ 3. Angka terbuka ──────────────────────────────────┐
 │  4 angka + satu bar KPI dengan penanda 65%           │
 └──────────────────────────────────────────────────────┘
 ┌─ 4. Lima misi (PIN + HORIZONTAL) ───────────────────┐
 │ [Legislasi presisi][Pengawasan terukur][Advokasi…]→  │
 │  ▬▬▬▬▬▬░░░░░░░░░░░░░░  progres                       │
 └──────────────────────────────────────────────────────┘
 ┌─ 5. Alur legislasi (PIN) ───────────────────────────┐
 │  Judul diam di kiri | 5 langkah menyala bergantian   │
 └──────────────────────────────────────────────────────┘
 ┌─ 6. Struktur ───────────────────────────────────────┐
 │  Daftar baris: Dewan Inti, Komisi, Badan, BK         │
 └──────────────────────────────────────────────────────┘
 ┌─ 7. Aspirasi (blok oranye penuh) ───────────────────┐
 │  Masalah di asrama, lab, atau PKL? + kolom lacak tiket│
 └──────────────────────────────────────────────────────┘
 ┌─ 8. Footer (terungkap) ─────────────────────────────┐
 │  Wordmark raksasa, kontak, hashtag                   │
 └──────────────────────────────────────────────────────┘
```

Garis tipis 2px di tepi atas layar menunjukkan progres scroll (`--buah`). Ini satu-satunya indikator progres global.

### 6.1 Hero

- Hero memakai kanvas botani `Chronicles` (ketik lembut → tahan 8 detik dengan kupu-kupu otomatis setiap 2 detik → hapus lembut → ulang), dilengkapi fallback statis saat `prefers-reduced-motion` aktif.
- Pelepah sawit berupa satu SVG garis (di bawah 4 KB) di belakang teks. Saat scroll, pelepah bergerak lebih lambat dari teks (`data-speed="0.8"`), teks naik sedikit lebih cepat. Itulah parallax hero.
- Empat angka: regulasi aktif di JDIH, RUU yang sudah disahkan dari target 4, persentase aspirasi dibalas dalam 48 jam, rata-rata skor KPI. Jika data belum ada, tampilkan "Belum ada data". **Jangan memalsukan angka.**
- Tidak ada foto di hero.

### 6.2 Manifesto (pin 1)

- Pin selama sekitar 1.5 layar scroll.
- Isi: kalimat visi, ditulis besar (H2). Kata-kata menyala dari `opacity 0.18` ke `1` mengikuti scroll (pola Kata menyala).
- Di tengah pin, latar bertransisi dari `--kertas` ke `--pelepah`, teks berubah ke `--kertas`. Ini satu-satunya "momen gelap" di Beranda.
- Setelah selesai, unpin dan lanjut ke section berikutnya, tetap di latar gelap sampai akhir Angka terbuka lalu kembali ke kertas.

### 6.3 Angka terbuka

- Empat angka besar dengan hitung naik, sekali saja.
- Satu bar KPI contoh dari data nyata (skor ormawa teratas atau rata-rata). Bar tebal 8px dengan **garis putus-putus vertikal tepat di 65%** diberi label "Batas lulus 65%". Bar terisi saat masuk layar.
- Jika belum ada data KPI, ganti dengan penjelasan satu kalimat dan tautan ke "Cara penilaian".

### 6.4 Lima misi (pin 2, horizontal scroll)

- Satu panel per misi: Legislasi presisi, Pengawasan terukur, Advokasi berbasis riset, Transparansi dan perlindungan, Kaderisasi dan sinergi.
- Isi panel: judul besar (Bricolage, `clamp(3rem, 8vw, 7rem)`), dua kalimat penjelasan, satu tautan ke halaman terkait (Regulasi, Rapor, Riset, Aspirasi, Agenda).
- Tidak ada nomor 01–05 karena misi bukan urutan.
- Lebar panel `70vw` desktop, `84vw` mobile. Radius `20px`. Warna panel bergantian `--lembar` dan `--garis` pada latar kertas.
- Parallax di dalam panel: judul besar bergerak `data-speed` sedikit lebih cepat dari panelnya, memakai `containerAnimation`.
- Progres: lima segmen tipis di bawah. Segmen terisi sesuai panel aktif.

### 6.5 Alur legislasi (pin 3)

Ini memang urutan, jadi penomoran 1–5 boleh dipakai.

1. Perencanaan PROLEGMAS, maksimal 14 hari setelah pelantikan
2. Naskah Akademik dan draf, maksimal 14 hari kerja
3. Uji publik, minimal 7 hari kalender
4. Pembahasan DIM dan pengesahan paripurna
5. Pengundangan di JDIH, maksimal H+3

- Desktop: judul "Dari gagasan jadi aturan" diam di kiri. Di kanan, lima langkah menyala satu per satu mengikuti scroll, langkah lama meredup ke `opacity 0.35`. Garis vertikal di samping bertambah panjang.
- Mobile: lima dot di atas sebagai indikator, satu kartu langkah ditampilkan bergantian dengan cross-fade `250ms`.
- Jika ada RUU yang sedang uji publik, langkah 3 diberi blok `--buah` berisi sisa hari dan tombol "Kirim masukan pasal".

### 6.6 Struktur

- Daftar baris tinggi, bukan kartu. Satu baris per unit: Dewan Inti, Komisi I, II, III, Badan TI dan PDD, PSDO, Kestari.
- Desktop: hover pada baris memperlebar baris dan menampilkan tugas pokok (`--dur-ui`). Mobile: ketuk untuk membuka (accordion).
- **Badan Kehormatan** merupakan gabungan tiga badan kelengkapan (**Badan TI & PDD**, **Badan PSDO**, dan **Badan Kestari**) yang menjalankan tugas operasional masing-masing sekaligus penegakan kode etik dan Pakta Integritas.

### 6.7 Aspirasi

- Satu blok penuh `--buah`, teks `--tinta`. Judul: "Ada masalah di asrama, lab, atau PKL? Laporkan."
- Dua aksi: tombol "Sampaikan aspirasi" dan kolom "Lacak tiket" (isi kode `ASP-2026-0042`, tombol "Lacak").
- Satu kalimat jaminan: "Identitasmu tidak pernah dibuka ke pihak terlapor."
- Hanya animasi Baris naik pada judul. Tidak ada yang lain.

### 6.8 Footer

- Footer terungkap: konten di atasnya bergeser naik seperti tirai (`position: sticky; bottom: 0` pada footer, z-index di bawah).
- Wordmark "Chronicles" statis dengan aksen botani di bagian bawah.
- Isi: email, Instagram, alamat sekretariat, hashtag `#ParlemenChronicles` `#VokasiBerdaulat` `#KawalDenganData`, status layanan ("Helpdesk aktif, balasan awal maksimal 2×24 jam").

---

## 7. Halaman dalam

Halaman kerja dibuat tenang dan cepat. **Tanpa pin, tanpa horizontal scroll, tanpa Lenis.** Hanya animasi Baris naik pada H1 dan transisi CSS 150–250ms.

### Profil

- Visi dan nilai perjuangan ditulis besar. Empat nilai (Veritas, Integritas, Resonansi, Pragmatisme Vokasi) sebagai daftar baris.
- Struktur pengurus: foto opsional (WebP di bawah 60 KB, lazy). Jika foto asli ada, satu foto lebar dengan parallax halus (`data-speed` 0.9) boleh dipakai. Jika tidak, jangan pakai foto stok.
- Pakta Integritas: judul `position: sticky` di kiri, lima butir menggulung di kanan dengan tipografi besar. Murni CSS.

### Regulasi (JDIH)

- Layout 4 kolom filter : 8 kolom daftar. Di mobile, filter jadi lembar yang muncul dari bawah.
- Daftar berbentuk baris: judul, nomor regulasi, tahun, status (Berlaku, Diubah, Dicabut), dan tombol Unduh.
- **Hierarki regulasi** ditunjukkan dengan glyph lima batang vertikal kecil, tinggi batang terisi sesuai level (level 1 = AD/ART, semua batang terisi; level 5 = satu batang). Nama jenis ditulis di sebelahnya. Tidak perlu 5 gaya lencana.
- Pencarian satu kolom di atas, hasil langsung berubah saat mengetik.

### Aspirasi

- Urutan atas ke bawah: kotak jaminan kerahasiaan, form, lalu kolom lacak tiket.
- Kotak jaminan (border `1px --tinta`, radius sedang): NIM hanya untuk verifikasi mahasiswa aktif dan disimpan dalam bentuk hash, identitas tidak dibuka ke pihak terlapor, akses hanya Dewan Inti dan Komisi III.
- Form satu kolom, label di atas input, tinggi input `48px`. Kategori dipilih dengan chip besar.
- Setelah kirim: layar konfirmasi dengan kode tiket besar dan tombol "Salin kode".
- Pelacak tiket: garis waktu vertikal, empat status (Diterima, Diverifikasi, Diproses, Selesai) lengkap dengan waktu.
- Pita kuning `--buah` tipis jika offline: "Kamu sedang luring. Draf tersimpan di perangkat dan dikirim saat sinyal kembali."

### Rapor KPI (fase 2)

- Satu baris per program kerja: nama, ormawa, skor besar, status.
- Klik baris untuk membuka empat bar bobot (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%) dengan penanda 65%.
- Status: Lulus (`--lulus`) atau Perlu pembinaan (`--gagal`).

### Agenda (fase 2)

- Daftar kronologis, bukan kalender grid. Penanda khusus untuk sidang paripurna (Jumat malam atau Sabtu sore).

---

## 8. Komponen

Daftar lengkap. Jangan menambah komponen baru tanpa alasan.

| Komponen | Spesifikasi |
| :-- | :-- |
| Tombol utama | Latar `--pelepah`, teks `--kertas`, tinggi `48px`, radius `6px`, tanpa ikon panah |
| Tombol aspirasi | Latar `--buah`, teks `--tinta`, spesifikasi lain sama |
| Tombol sekunder | Border `1px --tinta`, latar transparan |
| Tautan | Garis bawah `1px`, ketebalan naik jadi `2px` saat hover |
| Input | Tinggi `48px`, border `1px --garis`, fokus `2px --pelepah`, radius `6px` |
| Chip | Tinggi `44px`, radius `6px`, terpilih = latar `--pelepah` |
| Baris daftar | Tinggi minimal `64px`, garis bawah `1px --garis` |
| Kartu | Latar `--lembar`, border `1px --garis`, radius `12px`, tanpa bayangan |
| Glyph level regulasi | Lima batang `4×16px`, jarak `3px` |
| Bar KPI | Tinggi `8px`, penanda 65% garis putus-putus vertikal |
| Garis waktu | Garis vertikal `2px`, titik `10px`, status aktif `--pelepah` |
| Toast | Kiri bawah, `--tinta` di atas `--kertas`, hilang setelah 4 detik |

Fokus keyboard: outline `2px --buah` dengan offset `3px` di seluruh situs.

---

## 9. Tulisan di antarmuka

- Bahasa Indonesia sehari-hari, kalimat aktif, sentence case.
- Tombol menyebut apa yang terjadi: "Sampaikan aspirasi", "Cari regulasi", "Lacak tiket", "Kirim masukan pasal", "Unduh PDF", "Salin kode". Hindari "Submit", "Klik di sini", "Selengkapnya".
- Satu aksi, satu nama, di seluruh alur. Tombol "Kirim aspirasi" menghasilkan toast "Aspirasi terkirim".
- Pesan error menyebut masalah dan cara memperbaiki: "NIM tidak ditemukan. Periksa 9 digit NIM di kartu mahasiswamu." Tidak meminta maaf, tidak samar.
- Keadaan kosong memberi langkah: "Belum ada regulasi di level ini. Coba level lain."
- Istilah internal diterjemahkan: "Uji publik" boleh, "RDPU" harus dijelaskan sekali, "DIM" ditulis "Daftar Inventarisasi Masalah (DIM)" pada kemunculan pertama.

---

## 10. Performa dan aksesibilitas

### Anggaran

| Halaman | JS awal (gzip) | Catatan |
| :-- | :-- | :-- |
| Beranda | ≤ 180 KB | GSAP, ScrollTrigger, Lenis dimuat setelah first paint (dynamic import) |
| Aspirasi, Regulasi, Rapor | ≤ 130 KB | Tanpa GSAP dan Lenis |

- Lighthouse mobile Performance ≥ 90. Pantau juga CLS di bawah 0.05 (pin tidak boleh membuat layout melompat).
- Tanpa gambar wajib di Beranda. SVG di bawah 5 KB.
- Foto opsional: WebP, `loading="lazy"`, dimensi eksplisit.

### Aksesibilitas

- Kontras teks minimal 4.5:1. Teks oranye di kertas selalu `--buah-teks`.
- Semua animasi mati di `prefers-reduced-motion` (lihat 5.6).
- Section pin dan horizontal tetap bisa dibaca dengan keyboard: setiap panel berisi tautan yang bisa difokus, dan fokus pada panel di luar layar menggulir halaman ke posisi yang sesuai.
- Setiap pola motion punya padanan statis di HTML (urutan baca benar, tanpa konten tersembunyi).
- Skip link "Lompat ke isi" di awal halaman.

---

## 11. Daftar cek sebelum rilis

Beranda:

- [ ] Dalam 3 detik pertama, pengunjung tahu ini situs apa dan punya dua aksi jelas.
- [ ] Hanya tiga pin: Manifesto, Lima misi, Alur legislasi.
- [ ] Tidak ada animasi masuk yang sama di semua section.
- [ ] Scroll terasa halus di laptop biasa dan tidak patah di ponsel 3 tahun lalu.
- [ ] Putar layar, ubah ukuran jendela, dan muat ulang di tengah halaman: pin tidak rusak.
- [ ] Mode hemat berfungsi: Lenis mati, horizontal scroll menjadi baris geser.
- [ ] Mematikan JavaScript tetap menampilkan seluruh konten.

Seluruh situs:

- [ ] Hanya enam token warna (ditambah turunan) yang dipakai.
- [ ] Tidak ada bayangan, gradien, atau font mono.
- [ ] Semua target sentuh ≥ 44px.
- [ ] Aspirasi bisa diisi sampai selesai di jaringan Slow 3G.
- [ ] Setiap angka di layar berasal dari data nyata atau menampilkan "Belum ada data".
