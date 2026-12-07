# UX-HEURISTICS.md — Penerapan 10 Heuristik Nielsen

Dokumen ini mencatat bagaimana 10 heuristik usability Nielsen diadaptasi ke Portal Parlemen Aksara tanpa melanggar DESIGN.md v2.0. Fokusnya bukan menambah dekorasi, tetapi mengurangi tebakan, memperjelas status, dan memberi jalan keluar saat pengguna tersesat atau gagal.

## Ringkasan penerapan

| # | Heuristik | Masalah yang ditemukan | Adaptasi di portal |
| :-- | :-- | :-- | :-- |
| 1 | **Visibility of system status** | Pindah halaman terasa diam; jumlah hasil filter tidak diumumkan; pencarian tiket tidak punya status untuk pembaca layar. | Skeleton `app/loading.tsx`, `aria-live` pada hasil filter/rapor/pelacakan, status draf, label tombol “Mengirim…/Mencari…”, progress scroll Beranda, toast yang bisa ditutup. |
| 2 | **Match between system and real world** | Istilah JDIH, PROLEGMAS, DIM, GBHPK, SKMA muncul tanpa penjelasan di halaman kerja. | `GlossaryTerm` yang bisa diketuk, `InfoNote` kontekstual, Pusat Bantuan berbahasa sehari-hari, kamus 12 istilah, penjelasan status regulasi dan bobot KPI. |
| 3 | **User control and freedom** | Filter hanya bisa direset lewat satu tombol; draf hanya bisa dihapus langsung; sheet mobile tidak bisa ditutup dengan Escape/klik latar. | Reset filter JDIH & Rapor, chip filter aktif yang bisa dilepas, konfirmasi hapus draf, tombol “Kosongkan formulir”, Escape/klik latar untuk sheet, “Kembali ke atas”, skip link. |
| 4 | **Consistency and standards** | Navigasi aktif tidak ditandai untuk pembaca layar; halaman dalam tidak punya orientasi lokasi; label tindakan bercampur. | Breadcrumb di semua halaman dalam, `aria-current="page"` pada navigasi, komponen tombol/chip/InfoNote yang sama, satu nama aksi untuk satu hasil (“Lacak tiket”, “Kirim aspirasi”, “Salin kode”). |
| 5 | **Error prevention** | Validasi NIM/uraian baru muncul setelah server menolak; tipe file tidak dicek di perangkat; aksi destruktif langsung jalan. | Validasi inline NIM 9 digit dan uraian minimal 20 karakter, `maxLength`, pengecekan JPG/PNG/WebP dan 5 MB sebelum unggah, konfirmasi hapus draf, `noValidate` + fokus ke field bermasalah. |
| 6 | **Recognition rather than recall** | Pengguna harus mengingat kode tiket; filter aktif tidak terlihat; pengguna tidak tahu posisi halaman. | Daftar “Tiket terakhir dari perangkat ini”, chip filter aktif, breadcrumb, ringkasan “Menampilkan X dari Y”, kamus istilah, tautan bantuan di titik keputusan. |
| 7 | **Flexibility and efficiency of use** | Pencarian JDIH hanya bisa lewat klik; filter tidak bisa dibagikan; kode tiket harus disalin manual. | Shortcut `/` untuk fokus pencarian, filter tersinkron ke URL (`?q=&level=&status=&tahun=`) dan mendukung tombol Back, tombol “Salin kode” di layar sukses dan pelacak, tiket terakhir bisa dilacak satu klik. |
| 8 | **Aesthetic and minimalist design** | Bantuan berisiko menambah blok dan mengganggu ritme editorial. | Bantuan dilipat ke `InfoNote`/`GlossaryTerm`, bukan banner baru; tidak ada warna, bayangan, atau komponen baru di luar token DESIGN.md; satu area tetap punya satu tugas utama. |
| 9 | **Help users recognize, diagnose, and recover from errors** | Pesan error tidak selalu menyebut langkah perbaikan; halaman 404 tidak memberi jalan mencari; error boundary tidak memberi kode gangguan. | Pesan error menyebut field dan tindakan berikutnya, fokus otomatis ke alert/field, 404 dengan pencarian JDIH + tautan populer, error page dengan kode `digest` dan kontak, tautan bantuan dari setiap alur. |
| 10 | **Help and documentation** | Tidak ada satu tempat untuk menjelaskan istilah dan alur; bantuan tersebar di teks panjang. | Halaman `/bantuan` dengan daftar isi, kamus istilah, cara mencari regulasi, alur aspirasi, bobot KPI, tahap PROLEGMAS, dan kontak. Ditautkan dari header, footer, form, 404, dan error page. |

## Titik implementasi utama

| Area | Berkas |
| :-- | :-- |
| Breadcrumb & orientasi | `src/components/ui/Breadcrumbs.tsx` |
| Bantuan kontekstual | `src/components/ui/InfoNote.tsx` |
| Istilah yang bisa dijelaskan | `src/components/ui/GlossaryTerm.tsx` |
| Status pemuatan global | `src/app/loading.tsx` |
| Pusat bantuan | `src/app/bantuan/page.tsx` |
| Aspirasi: validasi, draf, tiket terbaru | `src/components/aspirasi/AspirasiPortal.tsx` |
| JDIH: filter URL, chip aktif, shortcut `/` | `src/components/regulasi/JdihBrowser.tsx` |
| Rapor: reset filter, aria-live, detail | `src/components/rapor/RaporView.tsx` |
| Navigasi mobile & bantuan | `src/components/layout/Header.tsx` |
| Pemulihan 404 & error | `src/app/not-found.tsx`, `src/app/error.tsx` |
| Komponen visual bersama | `src/app/globals.css` |

## Keputusan adaptasi

1. **Bantuan tidak menjadi banner baru.** Portal ini sengaja tenang; bantuan dimasukkan ke `<details>` dan popover istilah agar tidak bersaing dengan konten utama.
2. **Validasi tidak mematikan tombol submit.** Tombol tetap aktif sampai request dimulai; error muncul dekat field dan fokus dipindahkan ke sana, sesuai kebiasaan form yang bisa dipulihkan.
3. **State filter masuk ke URL.** Ini membuat hasil pencarian bisa dibagikan dan tombol Back bekerja, tanpa menambah library baru.
4. **Tiket disimpan di perangkat.** Karena pelacakan publik tidak memakai login, daftar tiket terakhir adalah pengganti riwayat akun yang paling jujur untuk MVP.
5. **Tidak ada heuristik yang mengorbankan DESIGN.md.** Tidak ada gradien, bayangan, font mono, label kapital baru, atau komponen dekoratif baru.

## Pemeriksaan

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`

Semua pemeriksaan di atas lulus setelah perubahan ini.
