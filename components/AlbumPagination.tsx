import Link from 'next/link';

import type { Album } from '@/data/albums';

import styles from './AlbumGallery.module.css';

interface Props {
  prev?: Album;
  next?: Album;
}

/** Previous / next album links shown beneath each album, as on the live site. */
export default function AlbumPagination({ prev, next }: Props) {
  if (!prev && !next) return null;

  return (
    <nav className={styles.pagination} aria-label="Albums">
      {prev ? (
        <Link className={styles.pageLink} href={`/gallery/${prev.slug}`} rel="prev">
          <svg className={styles.pageIcon} viewBox="0 0 9 16" aria-hidden="true" focusable="false">
            <polyline strokeMiterlimit="10" points="7.3,14.7 2.5,8 7.3,1.2" />
          </svg>
          <span className="visually-hidden">Previous album:</span>
          <span className={styles.pageTitle}>{prev.title}</span>
        </Link>
      ) : null}

      {next ? (
        <Link className={`${styles.pageLink} ${styles.pageNext}`} href={`/gallery/${next.slug}`} rel="next">
          <span className="visually-hidden">Next album:</span>
          <span className={styles.pageTitle}>{next.title}</span>
          <svg className={styles.pageIcon} viewBox="0 0 9 16" aria-hidden="true" focusable="false">
            <polyline strokeMiterlimit="10" points="1.6,1.2 6.5,7.9 1.6,14.7" />
          </svg>
        </Link>
      ) : null}
    </nav>
  );
}
