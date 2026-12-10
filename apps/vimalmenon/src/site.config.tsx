import type {
  Brand,
  FooterColumn,
  NavItem,
  SiteConfig,
  SiteFooterProps,
  SiteHeaderProps,
  SocialLink,
} from '@repo/shell';
import { Github, Instagram, Linkedin } from 'lucide-react';

import { footerNavigation, mainNavigation, profileUrls } from '@data';

export const site: SiteConfig = {
  description:
    'Full-stack developer in Hong Kong with 16 years building React, TypeScript and Python ' +
    'web products, Kubernetes platforms and cloud architecture. CKAD certified.',
  keywords: [
    'Vimal Menon',
    'full-stack developer',
    'Hong Kong developer',
    'React developer',
    'TypeScript',
    'Next.js',
    'Python',
    'FastAPI',
    'Kubernetes',
    'cloud architecture',
    'CKAD',
  ],
  locale: 'en_HK',
  name: 'Vimal Menon',
  ogImage: '/og-image.png',
  ogImageAlt: 'Vimal Menon — Senior Full-Stack Engineer',
  person: {
    jobTitle: 'Senior Full-Stack Engineer',
    knowsAbout: [
      'React',
      'TypeScript',
      'Next.js',
      'Python',
      'FastAPI',
      'Kubernetes',
      'Cloud architecture',
      'Azure',
    ],
    name: 'Vimal Menon',
    sameAs: [profileUrls.github, profileUrls.linkedin, profileUrls.instagram],
    worksFor: 'Société Générale',
  },
  url: 'https://vimalmenon.com',
};

const brand: Brand = {
  initials: 'VM',
  name: 'Vimal Menon',
};

const toNavItems = (items: ReadonlyArray<{ name: string; url: string }>): NavItem[] =>
  items.map((item) => ({ href: item.url, label: item.name }));

export const headerProps: SiteHeaderProps = {
  brand,
  nav: toNavItems(mainNavigation),
};

const social: SocialLink[] = [
  {
    external: true,
    href: profileUrls.github,
    icon: <Github className="h-4 w-4" />,
    label: 'GitHub',
  },
  {
    external: true,
    href: profileUrls.linkedin,
    icon: <Linkedin className="h-4 w-4" />,
    label: 'LinkedIn',
  },
  {
    external: true,
    href: profileUrls.instagram,
    icon: <Instagram className="h-4 w-4" />,
    label: 'Instagram',
  },
];

const columns: FooterColumn[] = [
  {
    links: toNavItems(footerNavigation).map(({ href, label }) => ({ href, label })),
    title: 'Explore',
  },
  {
    links: [
      { href: profileUrls.github, label: 'GitHub' },
      { href: profileUrls.linkedin, label: 'LinkedIn' },
      { href: profileUrls.instagram, label: 'Instagram' },
      { href: 'https://completeautomate.com/', label: 'Complete Automate' },
    ],
    title: 'Elsewhere',
  },
];

export const footerProps: SiteFooterProps = {
  brand,
  columns,
  contactHref: 'mailto:realvimalmenon@proton.me',
  contactLabel: 'realvimalmenon@proton.me',
  copyright: `© ${new Date().getFullYear()} Vimal Menon. All rights reserved.`,
  social,
};
