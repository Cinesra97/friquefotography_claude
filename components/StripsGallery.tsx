'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import type { Album, Photograph } from '@/data/albums';
import { buildStripRows, photoAlt, photoSizes } from '@/lib/gallery';

import styles from './AlbumGallery.module.css';

interface Props {
  album: Album;
  onOpen: (photo: Photograph) => void;
}

/** Container width assumed for the server render (a 1440px desktop). */
const SSR_WIDTH = 1440 * 0.94;

/**
 * Justified-rows gallery. Row composition depends on the pixel width of the
 * container, so it is measured on the client; the server renders the desktop
 * layout so the markup is complete without JavaScript.
 */
export default function StripsGallery({ album, onOpen }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(SSR_WIDTH);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width;
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const gutter = album.gutter;
  const rows = buildStripRows(album.photos, width, gutter, album.rowHeight ?? 400);
  const sizes = photoSizes(album);

  return (
    <div ref={ref} className={styles.strips} style={{ ['--gap-px' as string]: `${gutter}px` }}>
      {rows.map((row, rowIndex) => (
        <div className={styles.row} key={rowIndex}>
          {row.photos.map((photo) => {
            const index = album.photos.indexOf(photo);
            const flex = (photo.width / photo.height) * row.height;
            return (
              <figure
                key={photo.src}
                className={styles.rowItem}
                style={{ margin: 0, flex: `1 1 ${flex}px` }}
              >
                <button
                  type="button"
                  className={styles.item}
                  style={{ height: `${row.height}px` }}
                  onClick={() => onOpen(photo)}
                  aria-label={`Enlarge ${photoAlt(album, photo, index)}`}
                >
                  <Image
                    src={photo.src}
                    alt={photoAlt(album, photo, index)}
                    width={photo.width}
                    height={photo.height}
                    sizes={sizes}
                    loading="lazy"
                  />
                </button>
                {photo.caption ? <figcaption className={styles.caption}>{photo.caption}</figcaption> : null}
              </figure>
            );
          })}
        </div>
      ))}
    </div>
  );
}
