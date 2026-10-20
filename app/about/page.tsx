import type { Metadata } from 'next';
import Image from 'next/image';

import ContactForm from '@/components/ContactForm';
import { FluidBlock, FluidSection, SECTION_HEIGHT } from '@/components/FluidSection';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Eden was gifted her first camera at age 6 and has been photographing ever since. She has been published in several literary magazines, Best of College Photography books, and won awards at local photography contests.',
  alternates: { canonical: '/about' },
};

/* Camera photographs, with the grid areas the live site places them in. */
const CAMERAS = [
  {
    src: '/images/about/olympus-shoot-and-go-r-1.jpg',
    alt: 'Olympus Shoot & Go R film camera, front view',
    width: 1080,
    height: 714,
    desktop: '16/2/25/12',
    mobile: '14/2/20/10',
    z: 6,
  },
  {
    src: '/images/about/olympus-shoot-and-go-r-2.jpg',
    alt: 'Olympus Shoot & Go R film camera, side view with wrist strap',
    width: 1800,
    height: 1800,
    desktop: '16/13/25/21',
    mobile: '36/2/42/10',
    z: 8,
  },
  {
    src: '/images/about/olympus-stylus-410-1.jpg',
    alt: 'Olympus Stylus 410 digital camera, front view',
    width: 480,
    height: 360,
    desktop: '28/2/36/10',
    mobile: '22/2/28/10',
    z: 7,
  },
  {
    src: '/images/about/olympus-stylus-410-2.jpg',
    alt: 'Olympus Stylus 410 digital camera, back view showing the LCD panel',
    width: 869,
    height: 652,
    desktop: '28/11/36/19',
    mobile: '42/2/48/10',
    z: 9,
  },
  {
    src: '/images/about/vivitar-aquashot-1.jpg',
    alt: 'Vivitar Aquashot underwater digital camera beside its clear waterproof housing',
    width: 350,
    height: 170,
    desktop: '38/2/47/11',
    mobile: '28/2/34/10',
    z: 8,
  },
  {
    src: '/images/about/vivitar-aquashot-2.jpg',
    alt: 'Labelled diagram of the Vivitar Aquashot camera controls',
    width: 828,
    height: 241,
    desktop: '38/12/48/27',
    mobile: '48/2/54/10',
    z: 10,
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <FluidSection theme="white-bold" rows={{ desktop: 47, mobile: 53 }} gap={11} height={0} first>
        <FluidBlock desktop="4/2/6/10" mobile="2/2/4/10" align="start">
          <h1 className={styles.heading}>ABOUT</h1>
        </FluidBlock>

        <FluidBlock desktop="6/2/15/16" mobile="6/2/12/10" align="start">
          <div className={`rich-text ${styles.body}`}>
            <p className="text-small">
              Eden was gifted her first camera at age 6 and has been photographing ever since.
            </p>
            <p className="text-small">
              She has been published in several literary magazines, Best of College Photography books, and won
              awards at local photography contests.
            </p>
            <p className="text-small">
              Eden is the current Treasurer and a member of the{' '}
              <a href="https://www.pennsouthphotoclub.org/" target="_blank" rel="noopener noreferrer">
                Penn South Photography Club
              </a>
              .
            </p>
            <p className="text-small">Here are a few of her earliest cameras, remembered fondly:</p>
          </div>
        </FluidBlock>

        <FluidBlock desktop="15/2/16/10" mobile="12/2/14/10" align="start" zIndex={7}>
          <p className={styles.caption}>First Film Camera: Olympus Shoot &amp; Go R</p>
        </FluidBlock>

        <FluidBlock desktop="27/2/28/10" mobile="20/2/22/10" align="start" zIndex={8}>
          <p className={styles.caption}>First Digital Camera: Olympus Stylus 410</p>
        </FluidBlock>

        <FluidBlock desktop="38/2/40/11" mobile="34/2/36/10" align="start" zIndex={9}>
          <p className={styles.caption}>
            First Underwater Camera: Vivitar Aquashot Underwater Digital Camera
          </p>
        </FluidBlock>

        {CAMERAS.map((camera) => (
          <FluidBlock
            key={camera.src}
            desktop={camera.desktop}
            mobile={camera.mobile}
            align="fill"
            zIndex={camera.z}
          >
            <span className={styles.photo}>
              <Image src={camera.src} alt={camera.alt} fill sizes="(max-width: 767px) 88vw, 40vw" />
            </span>
          </FluidBlock>
        ))}
      </FluidSection>

      <FluidSection theme="dark-bold" rows={{ desktop: 5, mobile: 29 }} gap={11} height={SECTION_HEIGHT.medium}>
        <FluidBlock desktop="1/2/6/9" mobile="1/2/7/10" align="start">
          <div className={styles.workText}>
            <h2 className={styles.workHeading}>LET’S WORK TOGETHER.</h2>
            <p className={styles.workBody}>
              Interested in working together? Fill out some info and we will be in touch shortly! We can&apos;t
              wait to hear from you!
            </p>
          </div>
        </FluidBlock>

        <FluidBlock desktop="1/14/2/26" mobile="6/2/30/10" align="start">
          <ContactForm variant="work-together" submitLabel="SEND" submitAlign="center" />
        </FluidBlock>
      </FluidSection>
    </>
  );
}

