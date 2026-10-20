import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { FluidBlock, FluidSection, SECTION_HEIGHT } from '@/components/FluidSection';
import Marquee from '@/components/Marquee';
import { getAlbum } from '@/data/albums';
import { site } from '@/data/site';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: site.name,
  description: site.description,
  alternates: { canonical: '/' },
};

/* The three albums the live home page features, with the home-page crops. */
const FEATURED = [
  {
    slug: 'microscopy',
    image: '/images/home/featured-microscopy.jpg',
    width: 3016,
    height: 4032,
    title: { desktop: '9/2/11/10', mobile: '8/2/10/10', z: 7 },
    cover: { desktop: '10/2/23/10', mobile: '14/2/24/10', z: 1 },
  },
  {
    slug: 'catalina-island-2025',
    image: '/images/home/featured-catalina-island-2025.jpg',
    width: 4000,
    height: 3000,
    title: { desktop: '5/10/7/18', mobile: '12/2/14/10', z: 8 },
    cover: { desktop: '6/10/24/18', mobile: '24/2/35/10', z: 2 },
  },
  {
    slug: 'italy-2026',
    image: '/images/home/featured-italy-2026.jpg',
    width: 3370,
    height: 2250,
    title: { desktop: '12/18/14/26', mobile: '35/2/37/10', z: 9 },
    cover: { desktop: '13/18/23/26', mobile: '37/2/45/10', z: 2 },
  },
] as const;

export default function HomePage() {
  return (
    <>
      {/* Logo + biography */}
      <FluidSection theme="black" rows={{ desktop: 10, mobile: 17 }} gap={11} height={SECTION_HEIGHT.small} first>
        <FluidBlock desktop="1/11/7/17" mobile="1/2/7/10" align="fill">
          <span className={styles.logo}>
            <Image
              src="/images/site/frique-fotography-logo.jpg"
              alt="Frique Fotography logo"
              fill
              sizes="(max-width: 767px) 80vw, 25vw"
              priority
            />
          </span>
        </FluidBlock>

        <FluidBlock desktop="7/3/11/25" mobile="10/2/15/10" align="start">
          <p className={styles.bio}>{site.homeBio}</p>
        </FluidBlock>
      </FluidSection>

      {/* Featured albums */}
      <FluidSection theme="dark" rows={{ desktop: 24, mobile: 44 }} gap={15} height={SECTION_HEIGHT.medium}>
        <FluidBlock desktop="1/1/5/27" mobile="1/1/8/11" align="fill">
          <Marquee />
        </FluidBlock>

        {FEATURED.map((item) => {
          const album = getAlbum(item.slug);
          if (!album) return null;
          return (
            <FluidBlock
              key={item.slug}
              desktop={item.title.desktop}
              mobile={item.title.mobile}
              align="start"
              zIndex={item.title.z}
            >
              <p className={styles.featuredTitle}>{album.title}</p>
            </FluidBlock>
          );
        })}

        {FEATURED.map((item) => {
          const album = getAlbum(item.slug);
          if (!album) return null;
          return (
            <FluidBlock
              key={`${item.slug}-cover`}
              desktop={item.cover.desktop}
              mobile={item.cover.mobile}
              align="fill"
              zIndex={item.cover.z}
            >
              <Link className={styles.cover} href={`/gallery/${album.slug}`} aria-label={`View the ${album.title} album`}>
                <Image
                  src={item.image}
                  alt={`${album.title} — album cover`}
                  fill
                  sizes="(max-width: 767px) 88vw, 30vw"
                />
              </Link>
            </FluidBlock>
          );
        })}

        <FluidBlock desktop="23/2/25/8" mobile="10/2/12/10" align="start" zIndex={6}>
          <h1 className={styles.galleryLink}>
            <Link href="/gallery">GALLERY</Link>
            <span className={styles.galleryChevron} aria-hidden="true">
              〉
            </span>
          </h1>
        </FluidBlock>
      </FluidSection>
    </>
  );
}

