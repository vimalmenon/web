export interface SitePerson {
  name: string;
  jobTitle?: string;
  knowsAbout?: string[];
  worksFor?: string;
  sameAs?: string[];
  email?: string;
}

export interface SiteConfig {
  name: string;
  url: string;
  description: string;
  locale?: string;
  keywords?: string[];
  twitterHandle?: string;
  /** Absolute or root-relative path to the 1200x630 share card. */
  ogImage?: string;
  ogImageAlt?: string;
  person?: SitePerson;
  /** Extra schema.org nodes (e.g. Organization) merged into the graph. */
  extraJsonLd?: Record<string, unknown>[];
}
