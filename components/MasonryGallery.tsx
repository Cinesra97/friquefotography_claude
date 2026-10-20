'use client';

import Image from 'next/image';

import type { Album, Photograph } from '@/data/albums';
import { masonryColumns, packMasonry, photoAlt, photoSizes } from '@/lib/gallery';

import styles from './AlbumGallery.module.css';

interface Props {
  album: Album;
  onOpen: (photo: Photograph) => void;
}

function Columns({
  album,
  columns,
  className,
  onOpen,
}: {
  album: Album;
  columns: Photograph[][];
  className: string;
  onOpen: (photo: Photograph) => void;
}) {
  const sizes = photoSizes(album);
  return (
    <div className={`${styles.masonry} ${className}`}>
      {columns.map((photos, columnIndex) => (
        <div className={styles.column} key={columnIndex}>
          {photos.map((photo) => {
            const index = album.photos.indexOf(photo);
            return (
              <figure key={photo.src} style={{ margin: 0 }}>
                <button
                  type="button"
                  className={styles.item}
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

export default function MasonryGallery({ album, onOpen }: Props) {
  const desktopCount = masonryColumns(album);
  const mobileCount = masonryColumns(album, true);
  const desktop = packMasonry(album, desktopCount);
  const needsMobileVariant = desktopCount !== mobileCount;
  const mobile = needsMobileVariant ? packMasonry(album, mobileCount) : null;

  return (
    <>
      <Columns
        album={album}
        columns={desktop}
        className={needsMobileVariant ? styles.desktopOnly : ''}
        onOpen={onOpen}
      />
      {mobile ? (
        <Columns album={album} columns={mobile} className={styles.mobileOnly} onOpen={onOpen} />
      ) : null}
    </>
  );
}
