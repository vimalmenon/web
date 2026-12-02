import { BlogCollections } from '@data';

import type { MetadataRoute } from 'next';

// output: 'export' means no server, so this is generated at build time.
export const dynamic = 'force-static';

const SITE_URL = 'https://completeautomate.com';

// Every URL here ends in a slash. The export serves `/services/index.html`, so
// `/services` is a redirect source, and a sitemap that lists redirects is a
// sitemap that asks a crawler to index the wrong URL. lastModified is a real
// date rather than `new Date()` so every build does not claim the whole site
// changed today.
const staticRoutes: MetadataRoute.Sitemap = [
  { changeFrequency: 'monthly', lastModified: '2026-11-30', priority: 1, url: `${SITE_URL}/` },
  {
    changeFrequency: 'monthly',
    lastModified: '2026-11-30',
    priority: 0.9,
    url: `${SITE_URL}/services/`,
  },
  {
    changeFrequency: 'weekly',
    lastModified: '2026-12-02',
    priority: 0.9,
    url: `${SITE_URL}/blogs/`,
  },
  {
    changeFrequency: 'monthly',
    lastModified: '2026-11-30',
    priority: 0.7,
    url: `${SITE_URL}/about/`,
  },
  {
    changeFrequency: 'monthly',
    lastModified: '2026-11-30',
    priority: 0.7,
    url: `${SITE_URL}/contact/`,
  },
  {
    changeFrequency: 'weekly',
    lastModified: '2026-12-02',
    priority: 0.6,
    url: `${SITE_URL}/changelog/`,
  },
  {
    changeFrequency: 'yearly',
    lastModified: '2026-11-30',
    priority: 0.3,
    url: `${SITE_URL}/privacy/`,
  },
  {
    changeFrequency: 'yearly',
    lastModified: '2026-11-30',
    priority: 0.3,
    url: `${SITE_URL}/terms/`,
  },
];

// /login and /auth/callback are deliberately absent: both are noindex.

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = BlogCollections.flatMap((collection) => collection.entries);

  const blogRoutes: MetadataRoute.Sitemap = posts.map((entry) => ({
    changeFrequency: 'monthly',
    lastModified: entry.publishedAt,
    priority: 0.8,
    url: `${SITE_URL}/blogs/${entry.id}/`,
  }));

  const videoRoutes: MetadataRoute.Sitemap = posts
    .filter((entry) => entry.youtubeId)
    .map((entry) => ({
      changeFrequency: 'monthly',
      lastModified: entry.uploadDate ?? entry.publishedAt,
      priority: 0.6,
      url: `${SITE_URL}/videos/${entry.id}/`,
    }));

  return [...staticRoutes, ...blogRoutes, ...videoRoutes];
}
