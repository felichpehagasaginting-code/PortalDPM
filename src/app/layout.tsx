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

const playfair = localFont({
  src: './fonts/playfair-display-latin-600.woff2',
  weight: '600',
  style: 'normal',
  display: 'swap',
  preload: false,
  variable: '--font-serif',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://chronicles.dpmcwe.workers.dev',
  ),
  title: {
    default: 'Parlemen Chronicles — DPM Poltek CWE',
    template: '%s — Parlemen Chronicles',
  },
  description:
    'Rumah terbuka DPM Politeknik Kelapa Sawit Citra Widya Edukasi: aturan kampus, catatan sidang, rapor ormawa, ruang aspirasi, dan Studio Chronicles.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F1EBE0',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${bricolage.variable} ${jakarta.variable} ${playfair.variable}`}>
      <body id="atas">
        <a className="skip-link" href="#isi">
          Lompat ke isi
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
