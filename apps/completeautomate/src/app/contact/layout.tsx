import type { ReactNode } from 'react';

import type { Metadata } from 'next';

// The page itself is a client component (it posts a form), and a client module
// cannot export metadata — so the metadata lives here, above it.
export const metadata: Metadata = {
  alternates: {
    canonical: 'https://completeautomate.com/contact/',
  },
  description:
    'Talk to Complete Automate about automating a workflow — scope, timeline and what it takes to get an AI automation system live in your business.',
  openGraph: {
    description:
      'Talk to Complete Automate about automating a workflow — scope, timeline and what it takes to get an AI automation system live in your business.',
    siteName: 'Complete Automate',
    title: 'Contact | Complete Automate',
    type: 'website',
    url: 'https://completeautomate.com/contact/',
  },
  title: 'Contact',
};

const ContactLayout: React.FC<{ children: ReactNode }> = ({ children }) => children;

export default ContactLayout;
