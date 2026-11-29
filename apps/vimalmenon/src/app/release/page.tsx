import { JSX } from 'react';

import type { Metadata } from 'next';

import { navigationMap } from '@data';
import { MainLayout } from '@layouts';
import { Release as ReleaseViews } from '@views';

export const metadata: Metadata = {
  alternates: { canonical: '/release/' },
  description:
    'Open source projects by Vimal Menon — homelab infrastructure, microservices and web apps, with the stack behind each one.',
  title: 'Projects',
};

export default function Release(): JSX.Element {
  return (
    <MainLayout navigation={navigationMap.Release}>
      <ReleaseViews />
    </MainLayout>
  );
}
