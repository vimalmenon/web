import { JSX } from 'react';

import type { Metadata } from 'next';

import { navigationMap } from '@data';
import { MainLayout } from '@layouts';
import { Home as HomeView } from '@views';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // absolute, or the layout template would render "Vimal Menon | Vimal Menon"
  title: { absolute: 'Vimal Menon | Full-Stack Developer & Cloud Architect' },
};

export default function Home(): JSX.Element {
  return (
    <MainLayout navigation={navigationMap.Home}>
      <HomeView />
    </MainLayout>
  );
}
