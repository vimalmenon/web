import { JSX } from 'react';

import { buildMetadata, siteJsonLd } from '@repo/shell';

import type { Metadata } from 'next';

import { Geist, Geist_Mono } from 'next/font/google';

import { ThemeContext } from '@contexts';

import { site } from '../site.config';

import './globals.css';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});

const TITLE = 'Vimal Menon | Full-Stack Developer & Cloud Architect';

// Shared shell helper: one description of the site drives canonical, Open Graph,
// Twitter and robots, so a page can't drift out of sync with the layout.
const base = buildMetadata(site, {
  absolute: true,
  description: site.description,
  path: '/',
  title: TITLE,
});

export const metadata: Metadata = {
  ...base,
  authors: [{ name: 'Vimal Menon', url: site.url }],
  creator: 'Vimal Menon',
  title: { default: TITLE, template: '%s | Vimal Menon' },
};

const STRUCTURED_DATA = siteJsonLd(site);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): JSX.Element {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}>
        <ThemeContext>{children}</ThemeContext>
      </body>
    </html>
  );
}
