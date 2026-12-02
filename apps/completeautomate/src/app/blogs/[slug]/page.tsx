import { JSX } from 'react';

import { BlogCollections } from '@data';

import type { Metadata } from 'next';

import Link from 'next/link';
import { notFound } from 'next/navigation';

const SITE_URL = 'https://completeautomate.com';

const allEntries = BlogCollections.flatMap((collection) =>
  collection.entries.map((entry) => ({ collection, entry }))
);

const findPost = (slug: string): (typeof allEntries)[number] | undefined =>
  allEntries.find(({ entry }) => entry.id === slug);

const countWords = (paragraphs: string[]): number =>
  paragraphs.join(' ').split(/\s+/).filter(Boolean).length;

// Three same-collection posts first, then the most recent elsewhere, so every
// post has a route deeper into the blog rather than only back to the index.
const relatedPosts = (slug: string): (typeof allEntries)[number]['entry'][] => {
  const current = findPost(slug);

  if (!current) {
    return [];
  }

  const sameCollection = current.collection.entries.filter((entry) => entry.id !== slug);
  const elsewhere = allEntries
    .filter(({ collection, entry }) => collection.id !== current.collection.id && entry.id !== slug)
    .map(({ entry }) => entry);

  return [...sameCollection, ...elsewhere].slice(0, 3);
};

export function generateStaticParams(): { slug: string }[] {
  return allEntries.map(({ entry }) => ({ slug: entry.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = findPost(slug)?.entry;

  if (!entry) {
    return {};
  }

  const url = `${SITE_URL}/blogs/${slug}/`;
  const image = `${SITE_URL}/og/${slug}.png`;

  return {
    alternates: {
      canonical: url,
    },
    description: entry.description,
    openGraph: {
      description: entry.description,
      images: [{ alt: entry.title, height: 630, url: image, width: 1200 }],
      publishedTime: entry.publishedAt,
      section: findPost(slug)?.collection.title,
      siteName: 'Complete Automate',
      tags: entry.tags,
      title: entry.title,
      type: 'article',
      url,
    },
    title: `${entry.title} | Complete Automate`,
    twitter: {
      card: 'summary_large_image',
      description: entry.description,
      images: [image],
      title: `${entry.title} | Complete Automate`,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<JSX.Element> {
  const { slug } = await params;
  const found = findPost(slug);

  if (!found) {
    notFound();
  }

  const { collection, entry } = found;
  const url = `${SITE_URL}/blogs/${slug}/`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@id': url,
    '@type': 'BlogPosting',
    articleSection: collection.title,
    author: {
      '@type': 'Person',
      name: 'Vimal Menon',
      sameAs: ['https://youtube.com/@real_vimal_menon', 'https://vimalmenon.com/'],
      url: `${SITE_URL}/about/`,
    },
    dateModified: entry.publishedAt,
    datePublished: entry.publishedAt,
    description: entry.description,
    headline: entry.title,
    image: [
      {
        '@type': 'ImageObject',
        height: 630,
        url: `${SITE_URL}/og/${slug}.png`,
        width: 1200,
      },
    ],
    inLanguage: 'en',
    isPartOf: {
      '@id': `${SITE_URL}/blogs/`,
      '@type': 'Blog',
      name: 'Complete Automate Blog',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    keywords: entry.tags.join(', '),
    mainEntityOfPage: {
      '@id': url,
      '@type': 'WebPage',
    },
    publisher: {
      '@id': `${SITE_URL}/#organization`,
      '@type': 'Organization',
      logo: {
        '@type': 'ImageObject',
        height: 512,
        url: `${SITE_URL}/favicon-192.png`,
        width: 192,
      },
      name: 'Complete Automate',
      url: `${SITE_URL}/`,
    },
    url,
    wordCount: countWords(entry.content),
    ...(entry.youtubeId && {
      video: {
        '@type': 'VideoObject',
        description: entry.description,
        embedUrl: `https://www.youtube.com/embed/${entry.youtubeId}`,
        name: entry.title,
        thumbnailUrl: `https://img.youtube.com/vi/${entry.youtubeId}/maxresdefault.jpg`,
        ...(entry.uploadDate && { uploadDate: entry.uploadDate }),
      },
    }),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', item: `${SITE_URL}/`, name: 'Home', position: 1 },
      { '@type': 'ListItem', item: `${SITE_URL}/blogs/`, name: 'Blog', position: 2 },
      { '@type': 'ListItem', item: url, name: entry.title, position: 3 },
    ],
  };

  const related = relatedPosts(slug);

  return (
    <div className="px-6 pb-20">
      <div className="mx-auto max-w-4xl">
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          type="application/ld+json"
        />
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          type="application/ld+json"
        />
        {/* Video iframe above the fold for Google prominence */}
        {entry.youtubeId && (
          <div>
            <div className="aspect-video overflow-hidden rounded-2xl border border-border/60 bg-surface/75 shadow-[0_20px_50px_rgb(15_23_42/0.08)]">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube.com/embed/${entry.youtubeId}`}
                title={entry.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <Link
              className="mt-2 inline-block text-xs font-semibold tracking-[0.08em] text-primary transition hover:text-primary/80 uppercase"
              href={`/videos/${entry.id}`}
            >
              Open in video player &rarr;
            </Link>
          </div>
        )}

        <Link
          className="mt-6 block text-sm font-semibold tracking-[0.08em] text-primary transition hover:text-primary/80 uppercase"
          href="/blogs"
        >
          &larr; Back to Blog
        </Link>

        <article className="mt-6 rounded-[2rem] border border-border/60 bg-surface/75 p-8 shadow-[0_24px_60px_rgb(15_23_42/0.1)] backdrop-blur-xl sm:p-12">
          <header>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                {collection.title}
              </span>
              <span className="rounded-full border border-border/60 bg-surface/80 px-3 py-1 text-xs font-medium text-muted">
                {entry.readTime}
              </span>
              <time className="text-xs font-medium text-muted" dateTime={entry.publishedAt}>
                {new Intl.DateTimeFormat('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'UTC',
                  year: 'numeric',
                }).format(new Date(entry.publishedAt))}
              </time>
            </div>

            <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl">
              {entry.title}
            </h1>

            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">{entry.description}</p>
          </header>

          <hr className="my-8 border-border/40" />

          <div className="space-y-6 text-base leading-8 text-foreground">
            {entry.content.length > 0 ? (
              entry.content.map((paragraph, index) => <p key={index}>{paragraph}</p>)
            ) : (
              <p className="italic text-muted">
                This article is still being written. Check back soon.
              </p>
            )}
          </div>

          <div className="mt-10 flex flex-wrap gap-2 border-t border-border/40 pt-6">
            {entry.tags.map((tag) => (
              <span
                className="rounded-full border border-border/60 bg-surface/80 px-3 py-1 text-xs font-medium text-muted"
                key={tag}
              >
                {tag}
              </span>
            ))}
          </div>
        </article>

        {/* The article ends by pointing at the service it belongs to, so a reader
            who arrives from search has somewhere to go that is not just the nav. */}
        <section className="mt-8 rounded-[1.5rem] border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
            Want this applied to your workflow?
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted">
            I audit one process, map where the work actually goes, and build the smallest automation
            that removes the repetitive part. If you want to see what that looks like for your team,
            start there.
          </p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              href="/services"
            >
              See the services
            </Link>
            <Link
              className="rounded-full border border-border/60 px-5 py-2 text-sm font-semibold text-foreground transition hover:bg-foreground/5"
              href="/contact"
            >
              Ask a question
            </Link>
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-10">
            <h2
              className="text-lg font-semibold tracking-[-0.02em] text-foreground"
              id="related-heading"
            >
              Related reading
            </h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {related.map((post) => (
                <li key={post.id}>
                  <Link
                    className="flex h-full flex-col rounded-2xl border border-border/60 bg-surface/75 p-5 transition hover:border-primary/30 hover:bg-surface"
                    href={`/blogs/${post.id}`}
                  >
                    <span className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                      {post.readTime}
                    </span>
                    <span className="mt-2 text-sm font-semibold text-foreground">{post.title}</span>
                    <span className="mt-2 line-clamp-3 text-xs leading-6 text-muted">
                      {post.description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-8 text-center">
          <Link
            className="text-sm font-semibold tracking-[0.08em] text-primary transition hover:text-primary/80 uppercase"
            href="/blogs"
          >
            &larr; Back to Blog
          </Link>
        </div>
      </div>
    </div>
  );
}
