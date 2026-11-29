import { Logo } from '@common';
import { HeaderNavigation } from '@data';
import type {
  Brand,
  FooterColumn,
  NavItem,
  SiteConfig,
  SiteFooterProps,
  SiteHeaderProps,
  SocialLink,
} from '@repo/shell';

export const site: SiteConfig = {
  description:
    'AI workflow automation for small business — Complete Automate designs AI systems that ' +
    'eliminate repetitive work, tighten operations, and give your team calmer systems to run on.',
  keywords: [
    'AI workflow automation',
    'AI automation for small business',
    'business automation services',
    'AI assistant for small business',
    'workflow automation consulting',
    'AI productivity tools',
    'automate business workflows',
  ],
  locale: 'en_US',
  name: 'Complete Automate',
  ogImage: '/logo.svg',
  url: 'https://completeautomate.com',
};

const brand: Brand = {
  logo: <Logo size={36} />,
  name: 'CompleteAutomate',
  tagline: 'AI-Powered Automation',
};

const toNavItems = (
  items: ReadonlyArray<{
    hidden?: boolean;
    label: string;
    url: string;
    children?: ReadonlyArray<{ label: string; url: string }>;
  }>
): NavItem[] =>
  items.map((item) => ({
    children: item.children?.map((child) => ({ href: child.url, label: child.label })),
    hidden: item.hidden,
    href: item.url,
    label: item.label,
  }));

export const headerProps: SiteHeaderProps = {
  brand,
  nav: toNavItems(HeaderNavigation),
};

const columns: FooterColumn[] = [
  {
    links: [
      { href: '/', label: 'Home' },
      { href: '/services', label: 'Services' },
      { href: '/blogs', label: 'Blogs' },
      { href: '/changelog', label: 'Changelog' },
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
    ],
    title: 'Company',
  },
  {
    links: [
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/terms', label: 'Terms & Conditions' },
    ],
    title: 'Legal',
  },
];

const social: SocialLink[] = [
  {
    href: 'https://youtube.com/@real_vimal_menon',
    icon: (
      <svg aria-hidden className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
        <path
          clipRule="evenodd"
          d="M19.812 5.418c.861.23 1.538.907 1.768 1.768C22 8.746 22 12 22 12s0 3.255-.418 4.814a2.504 2.504 0 01-1.768 1.768C18.254 19 12 19 12 19s-6.254 0-7.814-.418a2.504 2.504 0 01-1.768-1.768C2 15.255 2 12 2 12s0-3.255.418-4.814a2.504 2.504 0 011.768-1.768C5.746 5 12 5 12 5s6.254 0 7.814.418zM10 15l5.197-3L10 9v6z"
          fillRule="evenodd"
        />
      </svg>
    ),
    label: 'YouTube',
  },
  {
    href: 'https://x.com/TotalAutomate',
    icon: (
      <svg aria-hidden className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2H21l-6.558 7.495L22.16 22h-6.04l-4.73-6.177L5.984 22H3.226l7.014-8.014L2 2h6.193l4.276 5.633zM17.277 20.35h1.527L7.36 3.563H5.721z" />
      </svg>
    ),
    label: 'X',
  },
  {
    href: 'https://reddit.com/r/completeautomate',
    icon: (
      <svg aria-hidden className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C6.477 2 2 6.477 2 12c0 5.523 4.477 10 10 10s10-4.477 10-10S17.523 2 12 2zm4.944 7.306a1.37 1.37 0 01.64 2.577 2.574 2.574 0 01-.378 1.343c-.597.983-1.74 1.593-3.206 1.816v.876a.75.75 0 01-1.5 0v-.876c-1.466-.223-2.609-.833-3.206-1.816a2.574 2.574 0 01-.378-1.343 1.37 1.37 0 01.64-2.577 1.37 1.37 0 011.17 2.065 2.03 2.03 0 00-.253.674c.193.508.874.966 2.027 1.17v-2.418a1.37 1.37 0 111.5 0v2.418c1.153-.204 1.834-.662 2.027-1.17a2.03 2.03 0 00-.253-.674 1.37 1.37 0 011.17-2.065zM8.37 10.63a.87.87 0 100 1.74.87.87 0 000-1.74zm7.26 0a.87.87 0 100 1.74.87.87 0 000-1.74z" />
      </svg>
    ),
    label: 'Reddit',
  },
];

export const footerProps: SiteFooterProps = {
  brand,
  columns,
  contactHref: 'mailto:hello@completeautomate.com',
  contactLabel: 'hello@completeautomate.com',
  copyright: `© ${new Date().getFullYear()} Complete Automate. All rights reserved.`,
  social,
};
