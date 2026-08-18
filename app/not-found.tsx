import type { Metadata } from 'next';
import Link from 'next/link';

import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFound() {
  return (
    <section className={`${styles.section} theme-bright-inverse`}>
      <div className={styles.inner}>
        <h1 className={styles.heading}>Page not found</h1>
        <p className={styles.body}>The page you were looking for is not here.</p>
        <Link className={`btn-primary ${styles.button}`} href="/">
          Back to home
        </Link>
      </div>
    </section>
  );
}

