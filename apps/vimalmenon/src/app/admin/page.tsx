import { JSX } from 'react';

import type { Metadata } from 'next';

import { navigationMap } from '@data';
import { AdminLayout } from '@layouts';

export const metadata: Metadata = {
  alternates: { canonical: '/admin/' },
  robots: { follow: false, index: false },
  title: 'Admin',
};

export default function Release(): JSX.Element {
  return <AdminLayout navigation={navigationMap.admin}>Release</AdminLayout>;
}
