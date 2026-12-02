import type { ReactNode } from 'react';

import type { Metadata } from 'next';

// Client page, so the metadata lives in this layout. The login screen is a
// private entry point, not content: noindex and no canonical conflict.
export const metadata: Metadata = {
  alternates: {
    canonical: 'https://completeautomate.com/login/',
  },
  description: 'Sign in to the Complete Automate client portal.',
  openGraph: {
    description: 'Sign in to the Complete Automate client portal.',
    siteName: 'Complete Automate',
    title: 'Sign in | Complete Automate',
    type: 'website',
    url: 'https://completeautomate.com/login/',
  },
  robots: { follow: false, index: false },
  title: 'Sign in',
};

const LoginLayout: React.FC<{ children: ReactNode }> = ({ children }) => children;

export default LoginLayout;
