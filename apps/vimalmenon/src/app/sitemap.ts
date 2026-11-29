import type { MetadataRoute } from 'next';

// output: 'export' means no server, so this is generated at build time.
export const dynamic = 'force-static';

const BASE = 'https://vimalmenon.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { changeFrequency: 'monthly', lastModified, priority: 1, url: `${BASE}/` },
    { changeFrequency: 'monthly', lastModified, priority: 0.8, url: `${BASE}/release/` },
    { changeFrequency: 'weekly', lastModified, priority: 0.8, url: `${BASE}/blogs/` },
  ];
}
