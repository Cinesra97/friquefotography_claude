import type { Metadata } from 'next';

import ContactForm from '@/components/ContactForm';
import { FluidBlock, FluidSection, SECTION_HEIGHT } from '@/components/FluidSection';
import { site } from '@/data/site';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Get in touch with Frique Fotography — ${site.email}`,
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <FluidSection
      theme="white-bold"
      rows={{ desktop: 13, mobile: 20 }}
      gap={11}
      height={SECTION_HEIGHT.medium}
      first
    >
      <FluidBlock desktop="1/2/3/10" mobile="1/2/3/10" align="start">
        <h1>CONTACT</h1>
      </FluidBlock>

      <FluidBlock desktop="3/2/6/10" mobile="3/2/7/10" align="start">
        <div className={`rich-text ${styles.details}`}>
          <p>Email:</p>
          <p>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
      </FluidBlock>

      <FluidBlock desktop="1/14/14/26" mobile="7/2/21/10" align="start">
        <ContactForm submitLabel="Send" />
      </FluidBlock>
    </FluidSection>
  );
}

