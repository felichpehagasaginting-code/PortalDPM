import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const bricolage = localFont({
  src: './fonts/bricolage-grotesque-latin-wdth.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  preload: true,
  variable: '--font-display',
});

const jakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin-wght.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  preload: false,
  variable: '--font-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://parlemenaksara.vercel.app',
  ),
  title: {
    default: 'Parlemen Aksara — DPM Poltek CWE',
    template: '%s — Parlemen Aksara',
  },
  description:
    'Portal digital Dewan Perwakilan Mahasiswa Politeknik Kelapa Sawit Citra Widya Edukasi: JDIH, PROLEGMAS, risalah sidang, dan layanan aspirasi mahasiswa.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#EEF1EB',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${bricolage.variable} ${jakarta.variable}`}>
      <body id="atas">
        <a className="skip-link" href="#isi">
          Lompat ke isi
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
