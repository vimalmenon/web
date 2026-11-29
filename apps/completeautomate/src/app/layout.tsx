import { JSX } from 'react';

import { buildMetadata, SiteShell } from '@repo/shell';
import { CookieConsent, ThemeToggle } from '@common';
import { GoogleAnalytics } from '@next/third-parties/google';
import { ThemeProvider } from 'next-themes';

import type { Metadata } from 'next';

import { IBM_Plex_Mono, Sora } from 'next/font/google';

import './globals.css';

import { footerProps, headerProps, site } from '../site.config';

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-geist-sans',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  weight: ['400', '500'],
});

const base = buildMetadata(site, {
  absolute: true,
  description: site.description,
  path: '/',
  title: 'Complete Automate — AI Workflow Automation for Small Business',
});

export const metadata: Metadata = {
  ...base,
  icons: {
    apple: '/apple-touch-icon.png',
    icon: [
      { sizes: '16x16', type: 'image/png', url: '/favicon-16.png' },
      { sizes: '32x32', type: 'image/png', url: '/favicon-32.png' },
      { sizes: '192x192', type: 'image/png', url: '/favicon-192.png' },
      { type: 'image/svg+xml', url: '/icon.svg' },
    ],
    shortcut: '/favicon.ico',
  },
  title: {
    default: 'Complete Automate — AI Workflow Automation for Small Business',
    template: '%s | Complete Automate',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): JSX.Element {
  return (
    <html lang="en" suppressHydrationWarning className="overflow-x-clip">
      <body
        suppressHydrationWarning
        className={`${sora.variable} ${mono.variable} relative flex min-h-screen flex-col overflow-x-clip bg-background text-foreground antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          disableTransitionOnChange
          enableSystem
        >
          <SiteShell
            footer={footerProps}
            header={{ ...headerProps, themeSlot: <ThemeToggle /> }}
          >
            {children}
          </SiteShell>
        </ThemeProvider>
        <CookieConsent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'sales',
                email: 'hello@completeautomate.com',
              },
              description:
                'AI workflow automation for small business — design AI systems that eliminate repetitive work, tighten operations, and give your team calmer systems to run on.',
              logo: 'https://completeautomate.com/logo.svg',
              name: 'Complete Automate',
              sameAs: ['https://youtube.com/@real_vimal_menon'],
              url: 'https://completeautomate.com',
            }),
          }}
        />
      </body>
      <GoogleAnalytics gaId="G-M0XBLGNSN6" />
    </html>
  );
}
