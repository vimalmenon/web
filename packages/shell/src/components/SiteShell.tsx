import type { SiteShellProps } from '../types';

import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export const SiteShell: React.FC<SiteShellProps> = ({
  beforeMain,
  children,
  footer,
  header,
  skipToContentLabel = 'Skip to content',
}) => (
  <div className="flex min-h-screen flex-col">
    <a className="shell-skip-link" href="#main-content">
      {skipToContentLabel}
    </a>
    <SiteHeader {...header} />
    {beforeMain}
    <main className="flex-1 overflow-x-clip" id="main-content">
      {children}
    </main>
    <SiteFooter {...footer} />
  </div>
);
