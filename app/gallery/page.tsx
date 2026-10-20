import type { Metadata } from 'next';

import GalleryGrid from '@/components/GalleryGrid';
import { albums } from '@/data/albums';

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Photography albums by Frique Fotography.',
  alternates: { canonical: '/gallery' },
};

export default function GalleryPage() {
  return (
    <section className="theme-bright-inverse">
      <h1 className="visually-hidden">Gallery</h1>
      <GalleryGrid albums={albums} />
    </section>
  );
}

