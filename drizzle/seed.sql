-- Baseline seed data for Portal Parlemen Chronicles (Cloudflare D1)
-- Safe for public repository: contains zero raw NIMs, passwords, or private identities.

INSERT OR IGNORE INTO site_settings (key, value, updated_at)
VALUES (
  'portal_meta',
  '{"periode":"2027","waketum1_name":"Stiven Jhonatan Bangun","waketum1_angkatan":"2025","waketum1_prodi":"Budidaya Perkebunan Kelapa Sawit","waketum2_name":"Muhammad Nazif Fathoni","waketum2_angkatan":"2026","waketum2_prodi":"Teknologi Produksi Tanaman Perkebunan","profil_photo_url":null,"profil_photo_caption":null,"strict_nim_whitelist":true,"next_meeting_title":null,"next_meeting_date":null}',
  datetime('now')
);

-- 4 Priority PROLEGMAS Bills
INSERT OR IGNORE INTO bills (
  id, slug, title, summary, stage, academic_paper_url, draft_url,
  consult_start, consult_end, enacted_at, resulting_regulation_id, sort_order, updated_at
)
VALUES
  (
    'bill-pkl-001',
    'ruu-advokasi-perlindungan-pkl',
    'RUU Advokasi dan Perlindungan Mahasiswa PKL',
    'Mengatur standar K3, kelayakan barak, transparansi uang saku, serta mekanisme pendampingan cepat bagi mahasiswa yang sedang melaksanakan PKL di kebun maupun pabrik.',
    5,
    NULL,
    NULL,
    NULL,
    NULL,
    date('now', '-14 days'),
    NULL,
    1,
    datetime('now')
  ),
  (
    'bill-ormawa-002',
    'ruu-tata-kelola-ormawa',
    'RUU Tata Kelola dan Audit Organisasi Kemahasiswaan',
    'Menetapkan rubrik penilaian KPI empat bobot (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%), batas lulus 65, serta kewajiban publikasi LPJ tepat waktu.',
    3,
    NULL,
    NULL,
    datetime('now', '-1 day'),
    datetime('now', '+6 days'),
    NULL,
    NULL,
    2,
    datetime('now')
  ),
  (
    'bill-keterbukaan-003',
    'ruu-keterbukaan-informasi-anggaran',
    'RUU Keterbukaan Informasi dan Audit Anggaran',
    'Menjamin keterbukaan risalah sidang maksimal H+3, repositori JDIH terpadu, dan ringkasan laporan keuangan bulanan seluruh ormawa.',
    2,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    3,
    datetime('now')
  ),
  (
    'bill-pemira-004',
    'ruu-pemira-digital',
    'RUU Pemira Digital',
    'Mengatur kerangka hukum pemilihan raya mahasiswa secara elektronik melalui sistem independen KPUM (SmartPemira).',
    1,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    4,
    datetime('now')
  );
