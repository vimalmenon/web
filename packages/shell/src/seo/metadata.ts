import type { Metadata } from 'next';

import type { SiteConfig } from './SiteConfig';

export interface PageMetadataOptions {
  /** Page title. Omit for the site title itself. */
  title?: string;
  /** Use `true` when a parent layout template would otherwise double the site name. */
  absolute?: boolean;
  description?: string;
  /** Root-relative path, e.g. '/' or '/release/'. Self-referencing canonical. */
  path: string;
  image?: string;
  noIndex?: boolean;
  type?: 'website' | 'article' | 'profile';
}

const join = (base: string, path: string): string =>
  `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;

export const buildMetadata = (site: SiteConfig, options: PageMetadataOptions): Metadata => {
  const { absolute, description, image, noIndex, path, title, type = 'website' } = options;
  const pageTitle = title ?? site.name;
  const pageDescription = description ?? site.description;
  const url = join(site.url, path);
  const ogImage = image ? join(site.url, image) : site.ogImage ? join(site.url, site.ogImage) : undefined;

  return {
    alternates: { canonical: path },
    description: pageDescription,
    keywords: site.keywords,
    metadataBase: new URL(site.url),
    openGraph: {
      description: pageDescription,
      images: ogImage
        ? [{ alt: site.ogImageAlt ?? pageTitle, height: 630, url: ogImage, width: 1200 }]
        : undefined,
      locale: site.locale ?? 'en_US',
      siteName: site.name,
      title: pageTitle,
      type,
      url,
    },
    robots: noIndex
      ? { follow: false, index: false }
      : { follow: true, index: true, googleBot: { follow: true, index: true, 'max-image-preview': 'large' } },
    title: absolute ? { absolute: pageTitle } : pageTitle,
    twitter: {
      card: 'summary_large_image',
      description: pageDescription,
      images: ogImage ? [ogImage] : undefined,
      site: site.twitterHandle,
      title: pageTitle,
    },
  };
};
