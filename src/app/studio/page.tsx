import type { Metadata } from 'next';
import { ChroniclesStudio } from '@/components/botanical/ChroniclesStudio';

export const metadata: Metadata = {
  title: 'Studio Chronicles',
  description:
    'Ruang tipografi botani interaktif Parlemen Chronicles: ketik kata, atur palet dan pola gerak, lalu unduh poster PNG, SVG, video loop, atau arsip frame ZIP.',
};

export default function StudioPage() {
  return <ChroniclesStudio />;
}
