'use client';

import { useEffect, useState } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ChevronDown, Menu, X } from 'lucide-react';

import type { NavItem, SiteHeaderProps } from '../types';

import { Logo } from './Logo';

const isActive = (pathname: string, href: string): boolean =>
  href === '/' ? pathname === '/' : pathname.startsWith(href);

const NavLinkItem: React.FC<{ item: NavItem; pathname: string }> = ({ item, pathname }) => (
  <Link
    className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive(pathname, item.href)
        ? 'bg-primary/10 text-primary'
        : 'text-foreground/80 hover:bg-primary/10 hover:text-primary'
    }`}
    href={item.href}
  >
    {item.label}
  </Link>
);

export const SiteHeader: React.FC<SiteHeaderProps> = ({ brand, className, nav, themeSlot }) => {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();

  const visible = nav.filter((item) => !item.hidden);

  useEffect(() => {
    setOpen(false);
    setExpanded(null);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={`shell-header sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 text-foreground backdrop-blur-xl ${
        className ?? ''
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Logo brand={brand} />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {visible.map((item) =>
            item.children?.length ? (
              <div className="group relative" key={item.href}>
                <Link
                  className={`flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(pathname, item.href)
                      ? 'bg-primary/10 text-primary'
                      : 'text-foreground/80 hover:bg-primary/10 hover:text-primary'
                  }`}
                  href={item.href}
                >
                  {item.label}
                  <ChevronDown aria-hidden className="h-3.5 w-3.5" />
                </Link>
                <div className="invisible absolute left-0 top-full z-10 w-48 rounded-lg border border-border/60 bg-background p-1 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  {item.children.map((child) => (
                    <Link
                      className="block rounded-md px-3 py-2 text-sm text-foreground/80 hover:bg-primary/10 hover:text-primary"
                      href={child.href}
                      key={child.href}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <NavLinkItem item={item} key={item.href} pathname={pathname} />
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          {themeSlot ? <div className="hidden sm:block">{themeSlot}</div> : null}
          <button
            aria-controls="shell-mobile-nav"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 text-foreground md:hidden"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border/60 bg-background px-4 pb-6 pt-3 md:hidden" id="shell-mobile-nav">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {visible.map((item) => (
              <div key={item.href}>
                {item.children?.length ? (
                  <>
                    <button
                      aria-expanded={expanded === item.href}
                      className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-foreground"
                      onClick={() => setExpanded((v) => (v === item.href ? null : item.href))}
                      type="button"
                    >
                      {item.label}
                      <ChevronDown
                        aria-hidden
                        className={`h-4 w-4 transition-transform ${
                          expanded === item.href ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expanded === item.href ? (
                      <div className="ml-3 flex flex-col border-l border-border/60 pl-3">
                        {item.children.map((child) => (
                          <Link
                            className="rounded-md px-3 py-2 text-sm text-foreground/80"
                            href={child.href}
                            key={child.href}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <Link
                    className={`block rounded-md px-3 py-2 text-sm font-medium ${
                      isActive(pathname, item.href) ? 'bg-primary/10 text-primary' : 'text-foreground/80'
                    }`}
                    href={item.href}
                  >
                    {item.label}
                  </Link>
                )}
              </div>
            ))}
          </nav>
          {themeSlot ? <div className="mt-4 border-t border-border/60 pt-4">{themeSlot}</div> : null}
        </div>
      ) : null}
    </header>
  );
};
