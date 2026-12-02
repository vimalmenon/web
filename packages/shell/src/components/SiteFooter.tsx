import Link from 'next/link';

import type { SiteFooterProps } from '../types';

import { Logo } from './Logo';

export const SiteFooter: React.FC<SiteFooterProps> = ({
  brand,
  columns = [],
  contactHref,
  contactLabel,
  copyright,
  social = [],
  themeSlot,
}) => (
  <footer className="border-t border-border/60 bg-background/80">
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div className="md:col-span-2">
          <Logo brand={brand} />
          {contactHref ? (
            <a className="mt-3 inline-block text-sm text-muted-foreground hover:text-primary" href={contactHref}>
              {contactLabel ?? contactHref}
            </a>
          ) : null}
          {social.length ? (
            <ul className="mt-4 flex items-center gap-3">
              {social.map((link) => (
                <li key={link.href}>
                  <a
                    aria-label={link.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 text-muted-foreground transition hover:text-primary"
                    href={link.href}
                    rel={link.external === false ? undefined : 'noopener noreferrer'}
                    target={link.external === false ? undefined : '_blank'}
                  >
                    {link.icon}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {column.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.href}`}>
                  <Link className="text-sm text-foreground/80 transition hover:text-primary" href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-muted-foreground">{copyright ?? ''}</p>
        {themeSlot ? <div>{themeSlot}</div> : null}
      </div>
    </div>
  </footer>
);
