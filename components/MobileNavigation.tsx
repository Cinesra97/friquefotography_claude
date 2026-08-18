'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { primaryNav } from '@/data/site';

import { isCurrent } from './Navigation';
import styles from './MobileNavigation.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Element focus returns to when the menu closes. */
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  id: string;
}

export default function MobileNavigation({ open, onClose, triggerRef, id }: Props) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  /* Lock scrolling behind the overlay. */
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  /* Escape closes; Tab is trapped inside the panel. */
  useEffect(() => {
    if (!open) return;

    firstLinkRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusables = [
        triggerRef.current,
        ...Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? []),
      ].filter(Boolean) as HTMLElement[];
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
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, triggerRef]);

  return (
    <div
      id={id}
      ref={panelRef}
      className={`${styles.overlay} ${open ? styles.open : ''}`}
      hidden={!open}
    >
      <nav aria-label="Primary (mobile)">
        <ul className={styles.list}>
          {primaryNav.map((item, index) => {
            const current = isCurrent(pathname, item.href);
            return (
              <li key={item.href} className={styles.item}>
                <Link
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={item.href}
                  className={`${styles.link} ${current ? styles.active : ''}`}
                  aria-current={current ? 'page' : undefined}
                  onClick={onClose}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
