'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef } from 'react';

import type { Photograph } from '@/data/albums';

import styles from './Lightbox.module.css';

interface Props {
  photos: Photograph[];
  index: number;
  albumTitle: string;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/**
 * Full-screen photograph viewer, reproducing the Squarespace gallery lightbox:
 * dimmed backdrop, contained image, edge arrows and a close button.
 */
export default function Lightbox({ photos, index, albumTitle, onClose, onNavigate }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const photo = photos[index];

  const go = useCallback(
    (delta: number) => {
      const next = (index + delta + photos.length) % photos.length;
      onNavigate(next);
    },
    [index, photos.length, onNavigate],
  );

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          onClose();
          break;
        case 'ArrowRight':
          event.preventDefault();
          go(1);
          break;
        case 'ArrowLeft':
          event.preventDefault();
          go(-1);
          break;
        case 'Tab': {
          // Keep focus inside the dialog.
          const focusables = Array.from(
            overlayRef.current?.querySelectorAll<HTMLElement>('button') ?? [],
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
          break;
        }
        default:
          break;
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [go, onClose]);

  if (!photo) return null;

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`${albumTitle} — photograph ${index + 1} of ${photos.length}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
        <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
          <path d="M4.3,35.7L35.7,4.3" />
          <path d="M4.3,4.3l31.4,31.4" />
        </svg>
        <span className="visually-hidden">Close</span>
      </button>

      {photos.length > 1 ? (
        <>
          <button type="button" className={`${styles.control} ${styles.prev}`} onClick={() => go(-1)}>
            <svg viewBox="0 0 9 16" aria-hidden="true" focusable="false">
              <polyline strokeMiterlimit="10" points="7.3,14.7 2.5,8 7.3,1.2" />
            </svg>
            <span className="visually-hidden">Previous photograph</span>
          </button>
          <button type="button" className={`${styles.control} ${styles.next}`} onClick={() => go(1)}>
            <svg viewBox="0 0 9 16" aria-hidden="true" focusable="false">
              <polyline strokeMiterlimit="10" points="1.6,1.2 6.5,7.9 1.6,14.7" />
            </svg>
            <span className="visually-hidden">Next photograph</span>
          </button>
        </>
      ) : null}

      <figure className={styles.figure}>
        <Image
          key={photo.src}
          className={styles.image}
          src={photo.src}
          alt={photo.alt ?? `${albumTitle} — photograph ${index + 1} of ${photos.length}`}
          width={photo.width}
          height={photo.height}
          sizes="100vw"
          priority
        />
        {photo.caption ? <figcaption className={styles.caption}>{photo.caption}</figcaption> : null}
      </figure>
    </div>
  );
}
