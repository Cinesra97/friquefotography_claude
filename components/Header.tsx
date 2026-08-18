'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { site } from '@/data/site';

import CartIndicator from './CartIndicator';
import MobileNavigation from './MobileNavigation';
import Navigation from './Navigation';
import styles from './Header.module.css';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const menuId = useId();

  /* Close the overlay whenever the route changes. */
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  /* Publish the rendered header height so the mobile overlay can clear it. */
  useEffect(() => {
    const element = headerRef.current;
    if (!element) return;
    const publish = () =>
      document.documentElement.style.setProperty(
        '--header-height',
        `${element.getBoundingClientRect().height}px`,
      );
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className={`${styles.header} theme-bright-inverse ${menuOpen ? styles.menuOpen : ''}`}
      >
        {/* Desktop (>= 800px) */}
        <div className={styles.inner}>
          <div className={styles.branding}>
            <Link href="/" className={styles.title}>
              {site.name}
            </Link>
            <Navigation />
          </div>
          <div className={styles.actions}>
            <CartIndicator />
          </div>
        </div>

        {/* Mobile (< 800px) */}
        <div className={styles.mobileInner}>
          <CartIndicator />
          <Link href="/" className={styles.mobileTitle}>
            {site.name}
          </Link>
          <button
            ref={burgerRef}
            type="button"
            className={`${styles.burger} ${menuOpen ? styles.burgerOpen : ''}`}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className={styles.burgerLine} />
            <span className={styles.burgerLine} />
            <span className="visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </header>

      <MobileNavigation
        id={menuId}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        triggerRef={burgerRef}
      />
    </>
  );
}
