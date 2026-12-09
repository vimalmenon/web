import { render } from '@testing-library/react';

import { buildMetadata, siteJsonLd, SiteShell } from '@repo/shell';
import type { SiteConfig } from '@repo/shell';

import { site } from '../src/site.config';

const fixtureSite: SiteConfig = {
  description: 'A sample site for testing shared SEO builders.',
  keywords: ['sample', 'testing'],
  locale: 'en_GB',
  name: 'Example Site',
  ogImage: '/images/og.png',
  ogImageAlt: 'Example Site',
  person: {
    jobTitle: 'Software Engineer',
    knowsAbout: ['TypeScript', 'React'],
    name: 'Alex Example',
    sameAs: ['https://github.com/example'],
    worksFor: 'Example Company',
  },
  twitterHandle: '@example',
  url: 'https://example.com',
};

describe('SiteShell', () => {
  it('renders the shell landmarks and snapshot', () => {
    const { container } = render(
      <SiteShell
        footer={{
          brand: { initials: 'ES', name: 'Example Site' },
          copyright: '© 2026 Example Site',
        }}
        header={{
          brand: { initials: 'ES', name: 'Example Site' },
          nav: [{ href: '/', label: 'Home' }],
        }}
      >
        <p>Example content</p>
      </SiteShell>
    );

    expect(container.querySelectorAll('header')).toHaveLength(1);
    expect(container.querySelectorAll('footer')).toHaveLength(1);
    expect(container.querySelectorAll('main#main-content')).toHaveLength(1);
    expect(container).toMatchSnapshot();
  });
});

describe('buildMetadata', () => {
  it('builds the expected metadata object', () => {
    expect(
      buildMetadata(fixtureSite, {
        absolute: true,
        path: '/about/',
        title: 'About Example Site',
      })
    ).toMatchSnapshot();
  });
});

describe('siteJsonLd', () => {
  it('builds the expected Person and WebSite graph', () => {
    expect(siteJsonLd(site)).toMatchSnapshot();
  });
});
