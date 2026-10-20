import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import AlbumGallery from '@/components/AlbumGallery';
import AlbumPagination from '@/components/AlbumPagination';
import { albumExtras } from '@/components/albums/extras';
import { albums, albumNeighbours, getAlbum } from '@/data/albums';

interface Params {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return albums.map((album) => ({ slug: album.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const album = getAlbum(slug);
  if (!album) return { title: 'Album not found' };

  const description = album.description ?? `${album.title} — photographs by Frique Fotography.`;
  return {
    title: album.title,
    description,
    alternates: { canonical: `/gallery/${album.slug}` },
    openGraph: {
      title: `${album.title} — Frique Fotography`,
      description,
      url: `/gallery/${album.slug}`,
      images: [{ url: album.cover, alt: album.title }],
    },
  };
}

export default async function AlbumPage({ params }: Params) {
  const { slug } = await params;
  const album = getAlbum(slug);
  if (!album) notFound();

  const { prev, next } = albumNeighbours(album.slug);
  const extras = albumExtras[album.slug];

  return (
    <>
      {extras?.intro}

      <section className="theme-bright-inverse">
        {extras?.intro ? null : <h1 className="visually-hidden">{album.title}</h1>}
        <AlbumGallery album={album} />
      </section>

      {extras?.outro}

      <AlbumPagination prev={prev} next={next} />
    </>
  );
}
