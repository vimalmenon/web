import type { FC } from 'react';

import type { SiteConfig } from './SiteConfig';

/** Person + WebSite graph, cross-linked by @id so search engines merge them. */
export const siteJsonLd = (site: SiteConfig): Record<string, unknown> => {
  const personId = `${site.url}/#person`;
  const websiteId = `${site.url}/#website`;

  const graph: Record<string, unknown>[] = [
    {
      '@id': websiteId,
      '@type': 'WebSite',
      description: site.description,
      inLanguage: site.locale?.replace('_', '-') ?? 'en',
      name: site.name,
      publisher: site.person ? { '@id': personId } : undefined,
      url: site.url,
    },
  ];

  if (site.person) {
    graph.unshift({
      '@id': personId,
      '@type': 'Person',
      email: site.person.email,
      jobTitle: site.person.jobTitle,
      knowsAbout: site.person.knowsAbout,
      name: site.person.name,
      sameAs: site.person.sameAs,
      url: site.url,
      worksFor: site.person.worksFor
        ? { '@type': 'Organization', name: site.person.worksFor }
        : undefined,
    });
  }

  if (site.extraJsonLd?.length) graph.push(...site.extraJsonLd);

  return { '@context': 'https://schema.org', '@graph': graph };
};

export const JsonLd: FC<{ data: Record<string, unknown> }> = ({ data }) => (
  <script
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    type="application/ld+json"
  />
);
