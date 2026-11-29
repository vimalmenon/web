import type { ReactNode } from 'react';

export interface NavLink {
  label: string;
  href: string;
}

export interface NavItem extends NavLink {
  /** Nested links render as a disclosure menu on mobile and a dropdown on desktop. */
  children?: NavLink[];
  /** Hidden items are filtered out at render time (used to gate admin routes). */
  hidden?: boolean;
}

export interface Brand {
  name: string;
  /** Two letters shown when no logo node is supplied. */
  initials?: string;
  logo?: ReactNode;
  tagline?: string;
  href?: string;
}

export interface SocialLink extends NavLink {
  icon?: ReactNode;
  external?: boolean;
}

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export interface SiteHeaderProps {
  brand: Brand;
  nav: NavItem[];
  /** The site's own theme control — the shell stays out of theme ownership. */
  themeSlot?: ReactNode;
  className?: string;
}

export interface SiteFooterProps {
  brand: Brand;
  columns?: FooterColumn[];
  social?: SocialLink[];
  /** Shown under the brand, usually an address. */
  contactHref?: string;
  contactLabel?: string;
  copyright?: string;
  themeSlot?: ReactNode;
}

export interface SiteShellProps {
  header: SiteHeaderProps;
  footer: SiteFooterProps;
  children: ReactNode;
  /** Rendered between the header and <main> (vimalmenon.com uses a breadcrumb). */
  beforeMain?: ReactNode;
  skipToContentLabel?: string;
}
