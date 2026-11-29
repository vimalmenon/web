import { JSX } from 'react';

import type { Metadata } from 'next';

import { navigationMap } from '@data';
import { MainLayout } from '@layouts';
import { ICatchAll } from '@types';
import { Blogs as BlobsView } from '@views';

export const generateStaticParams = async (): Promise<ICatchAll[]> => [
  {
    page: [''],
  },
];

export const metadata: Metadata = {
  alternates: { canonical: '/blogs/' },
  description: 'Notes on React, TypeScript, Kubernetes and building software from Vimal Menon.',
  title: 'Blog',
};

export default function Blogs(): JSX.Element {
  return (
    <MainLayout navigation={navigationMap.blogs}>
      <BlobsView />
    </MainLayout>
  );
}
