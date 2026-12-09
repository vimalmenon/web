import type { JSX } from 'react';

import type { Metadata } from 'next';

import { navigationMap } from '@data';
import { MainLayout } from '@layouts';
import { Contact as ContactView } from '@views';

export const metadata: Metadata = {
  alternates: { canonical: '/contact/' },
  description:
    'Contact Vimal Menon about React, TypeScript, Python, FastAPI, Kubernetes, cloud architecture, or software engineering projects.',
  openGraph: {
    description:
      'Contact Vimal Menon about React, TypeScript, Python, FastAPI, Kubernetes, cloud architecture, or software engineering projects.',
    title: 'Contact | Vimal Menon',
    type: 'website',
  },
  title: 'Contact',
};

export default function Contact(): JSX.Element {
  return (
    <MainLayout navigation={navigationMap.Contact}>
      <ContactView />
    </MainLayout>
  );
}
