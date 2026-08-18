import type { Album } from '@/data/albums';

import AlbumCard from './AlbumCard';
import styles from './GalleryGrid.module.css';

export default function GalleryGrid({ albums }: { albums: Album[] }) {
  return (
    <div className={styles.grid}>
      {albums.map((album, index) => (
        <AlbumCard key={album.slug} album={album} priority={index < 2} />
      ))}
    </div>
  );
}
