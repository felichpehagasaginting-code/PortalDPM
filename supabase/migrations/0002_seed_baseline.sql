-- Baseline seed data for Portal Parlemen Aksara (2027)
-- Safe for public repository: contains zero raw NIMs or private identities.

INSERT INTO public.site_settings (key, value)
VALUES (
  'portal_meta',
  jsonb_build_object(
    'periode', '2027',
    'waketum1_name', 'Menyusul',
    'waketum1_angkatan', '2025',
    'waketum1_prodi', 'D3 Budidaya Perkebunan',
    'profil_photo_url', null,
    'profil_photo_caption', null,
    'strict_nim_whitelist', true,
    'next_meeting_title', null,
    'next_meeting_date', null
  )
)
ON CONFLICT (key) DO NOTHING;

-- 4 Priority PROLEGMAS Bills (1 enacted per baseline, 3 in legislative stages)
INSERT INTO public.bills (slug, title, summary, stage, consult_start, consult_end, enacted_at, sort_order)
VALUES
  (
    'ruu-advokasi-perlindungan-pkl',
    'RUU Advokasi dan Perlindungan Mahasiswa PKL',
    'Mengatur standar K3, kelayakan barak, transparansi uang saku, serta mekanisme pendampingan cepat bagi mahasiswa yang sedang melaksanakan PKL di kebun maupun pabrik.',
    5,
    NULL,
    NULL,
    CURRENT_DATE - INTERVAL '14 days',
    1
  ),
  (
    'ruu-tata-kelola-ormawa',
    'RUU Tata Kelola dan Audit Organisasi Kemahasiswaan',
    'Menetapkan rubrik penilaian KPI empat bobot (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%), batas lulus 65, serta kewajiban publikasi LPJ tepat waktu.',
    3,
    now() - INTERVAL '1 day',
    now() + INTERVAL '6 days',
    NULL,
    2
  ),
  (
    'ruu-keterbukaan-informasi-anggaran',
    'RUU Keterbukaan Informasi dan Audit Anggaran',
    'Menjamin keterbukaan risalah sidang maksimal H+3, repositori JDIH terpadu, dan ringkasan laporan keuangan bulanan seluruh ormawa.',
    2,
    NULL,
    NULL,
    NULL,
    3
  ),
  (
    'ruu-pemira-digital',
    'RUU Pemira Digital',
    'Mengatur kerangka hukum pemilihan raya mahasiswa secara elektronik melalui sistem independen KPUM (SmartPemira).',
    1,
    NULL,
    NULL,
    NULL,
    4
  )
ON CONFLICT (slug) DO NOTHING;
