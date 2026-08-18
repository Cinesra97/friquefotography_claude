'use client';

import { useState } from 'react';

import type { Album, Photograph } from '@/data/albums';
import { masonryGapVw } from '@/lib/gallery';

import Lightbox from './Lightbox';
import MasonryGallery from './MasonryGallery';
import StripsGallery from './StripsGallery';
import styles from './AlbumGallery.module.css';

const widthClass = {
  'full-bleed': styles.widthFullBleed,
  full: styles.widthFull,
  inset: styles.widthInset,
} as const;

export default function AlbumGallery({ album }: { album: Album }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const open = (photo: Photograph) => setOpenIndex(album.photos.indexOf(photo));

  return (
    <>
      <div
        className={`${styles.gallery} ${widthClass[album.width]}`}
        style={{ ['--gap' as string]: `${masonryGapVw(album.gutter)}vw` }}
      >
        <div className={styles.inner}>
          {album.layout === 'strips' ? (
            <StripsGallery album={album} onOpen={open} />
          ) : (
            <MasonryGallery album={album} onOpen={open} />
          )}
        </div>
      </div>

      {openIndex !== null ? (
        <Lightbox
          photos={album.photos}
          index={openIndex}
          albumTitle={album.title}
          onClose={() => setOpenIndex(null)}
          onNavigate={setOpenIndex}
        />
      ) : null}
    </>
  );
}
