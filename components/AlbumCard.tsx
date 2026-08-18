import Image from 'next/image';
import Link from 'next/link';

import type { Album } from '@/data/albums';

import styles from './GalleryGrid.module.css';

export default function AlbumCard({ album, priority = false }: { album: Album; priority?: boolean }) {
  return (
    <Link className={styles.card} href={`/gallery/${album.slug}`}>
      <span className={styles.imageWrap}>
        <Image
          src={album.cover}
          alt={album.title}
          fill
          sizes="(max-width: 767px) 100vw, 50vw"
          priority={priority}
        />
      </span>
      <h2 className={styles.title}>{album.title}</h2>
    </Link>
  );
}
