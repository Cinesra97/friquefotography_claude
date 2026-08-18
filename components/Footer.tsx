import Link from 'next/link';

import { footerNav, newsletter, site } from '@/data/site';

import { FluidBlock, FluidSection } from './FluidSection';
import NewsletterSignup from './NewsletterSignup';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer>
      <FluidSection theme="black-bold" rows={{ desktop: 11, mobile: 17 }} gap={11} height={10}>
        <FluidBlock desktop="1/2/4/26" mobile="2/2/4/10">
          <h2 className={styles.title}>{newsletter.heading}</h2>
        </FluidBlock>

        <FluidBlock desktop="4/2/9/26" mobile="4/2/13/10" align="fill">
          <NewsletterSignup />
        </FluidBlock>

        <FluidBlock desktop="9/12/10/16" mobile="13/2/15/10">
          <div className={styles.social}>
            <a
              className={styles.socialLink}
              href={site.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Frique Fotography on Instagram"
            >
              <svg className={styles.socialIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a
              className={styles.socialLink}
              href={`mailto:${site.email}`}
              aria-label={`Email ${site.email}`}
            >
              <svg className={styles.socialIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
                <path d="M3 6.5l9 6.5 9-6.5" />
              </svg>
            </a>
          </div>
        </FluidBlock>

        <FluidBlock desktop="10/2/12/26" mobile="15/2/17/10">
          <ul className={styles.links}>
            {footerNav.map((item) => (
              <li key={item.href}>
                <Link className={styles.link} href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </FluidBlock>
      </FluidSection>
    </footer>
  );
}
