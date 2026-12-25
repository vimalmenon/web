import type { ReactElement } from 'react';
import { Navigate, Route, useLocation } from 'react-router-dom';

export type RouteRedirect = { from: string; to: string; description: string };

export const ROUTE_REDIRECTS: readonly RouteRedirect[] = [
  {
    from: '/ask',
    to: '/sophia-qa?section=sophia',
    description: 'Ask Sophia merged into the Sophia & QA page',
  },
  { from: '/qa', to: '/sophia-qa?section=qa', description: 'Q&A merged into the Sophia & QA page' },
  {
    from: '/services',
    to: '/infrastructure/architecture',
    description: 'Services merged into Architecture',
  },
  {
    from: '/agents/org-chart',
    to: '/agents?tab=org-chart',
    description: 'Org chart folded into the AI Team hub',
  },
  {
    from: '/blog-writer',
    to: '/agents?tab=blog-writer',
    description: 'Blog Writer folded into the AI Team hub',
  },
  {
    from: '/youtube-script',
    to: '/agents?tab=youtube-script',
    description: 'YouTube Script folded into the AI Team hub',
  },
  {
    from: '/product-owner',
    to: '/team/product-owner/overview',
    description: 'Product Owner opens on Overview',
  },
  {
    from: '/product-owner/backlog',
    to: '/stories/backlog',
    description: 'Backlog moved to Stories',
  },
  {
    from: '/product-owner/create',
    to: '/stories/create',
    description: 'Story creation moved to Stories',
  },
  {
    from: '/product-owner/readiness',
    to: '/stories/backlog?view=readiness',
    description: 'Readiness folded into the Backlog readiness view',
  },
  {
    from: '/product-owner/roadmap',
    to: '/team/product-owner/epics?tab=plan',
    description: 'Roadmap merged into the Epics Plan tab',
  },
  {
    from: '/product-owner/traceability',
    to: '/team/product-owner/epics?tab=dependency',
    description: 'Traceability merged into the Epics Dependency tab',
  },
  {
    from: '/product-owner/coverage',
    to: '/stories/backlog?view=readiness#coverage',
    description: 'Coverage gaps folded into the Backlog readiness view',
  },
  {
    from: '/product-owner/focus',
    to: '/stories/create#focus',
    description: 'Focus folded into the Create story focus panel',
  },
  { from: '/stories', to: '/stories/backlog', description: 'Stories opens on Backlog' },
  {
    from: '/workflow-steps',
    to: '/agents?tab=youtube-script',
    description: 'Workflow steps embedded in the YouTube Script page',
  },
];

export const ROUTE_REDIRECT_TABLE: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(ROUTE_REDIRECTS.map(({ from, to }) => [from, to]))
);

export function normalizeRedirectPath(pathname: string): string {
  const trimmed = pathname.trim();
  const withLeadingSlash = `/${trimmed.replace(/^\/+/, '')}`;
  return withLeadingSlash === '/' ? '/' : withLeadingSlash.replace(/\/+$/, '');
}

export function getRedirectTarget(pathname: string): string | null {
  const normalized = normalizeRedirectPath(pathname);
  return ROUTE_REDIRECT_TABLE[normalized] ?? null;
}

function PreserveLocationRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}

export function buildRedirectRoutes(): ReactElement[] {
  return ROUTE_REDIRECTS.map(({ from, to }) => (
    <Route
      key={from}
      path={from}
      element={
        from === '/product-owner/backlog' || from === '/product-owner/create' ? (
          <PreserveLocationRedirect to={to} />
        ) : (
          <Navigate to={to} replace />
        )
      }
    />
  ));
}
