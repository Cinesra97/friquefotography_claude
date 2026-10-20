import type { MetadataRoute } from 'next';

import { albums } from '@/data/albums';
import { site } from '@/data/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: `${site.url}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${site.url}/gallery`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${site.url}/about`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${site.url}/contact`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${site.url}/donate`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${site.url}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  return [
    ...pages,
    ...albums.map((album) => ({
      url: `${site.url}/gallery/${album.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
