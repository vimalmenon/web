// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
// @ts-expect-error The checked script is an intentionally dependency-free JavaScript module.
import { parseRouteSource } from '../../../scripts/route-inventory-check.mjs';
import { AGENTS } from './lib/agents';
import { buildNav, isStoriesPath } from './nav';
import { AGENT_ROUTES, AGENT_TOOLS, OBSERVABILITY_HUB } from './nav/hubs';
import { ROUTE_REDIRECTS, ROUTE_REDIRECT_TABLE } from './routes/redirects';

type InventoryRoute = { path: string; navGroup: string } & (
  { classification: 'redirect'; target: string } | { classification: 'keep' | 'merge' | 'retire' }
);

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const liveRoutes = new Set<string>(
  parseRouteSource(fs.readFileSync(path.join(repoRoot, 'apps/admin/src/App.tsx'), 'utf8'))
);
const { routes }: { routes: InventoryRoute[] } = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'apps/admin/route-inventory.json'), 'utf8')
);

const nav = buildNav('AI Team');
const hubChildren = OBSERVABILITY_HUB.children;

function stripQuery(to: string) {
  return to.split(/[?#]/)[0];
}

function keepPaths(navGroup: string) {
  return new Set(
    routes
      .filter((route) => route.navGroup === navGroup && route.classification === 'keep')
      .map((route) => route.path)
  );
}

it('buildNav groups AI Team and Observability correctly', () => {
  expect(nav.map(({ text, to }) => [text, to])).toEqual([
    ['Overview', '/'],
    ['Work', '/work/stories'],
    ['Docs', '/features'],
    ['Chat', '/chat'],
    ['Stories', '/stories/backlog'],
    ['Team', '/team'],
    ['AI Team', '/agents'],
    ['Observability', '/observability'],
    ['Infrastructure', '/infrastructure/services'],
    ['Old', '/about'],
  ]);

  const team = nav[5];
  expect(team).toMatchObject({ text: 'Team', to: '/team' });
  expect('children' in team ? team.children.map(({ text, to }) => [text, to]) : undefined).toEqual([
    ['Team Overview', '/team'],
    ['Apollo', '/team/apollo'],
    ['Quality Analyst', '/team/quality-analyst'],
    ['QA Gap Register', '/team/quality-analyst/gaps'],
  ]);

  const docs = nav[2];
  expect(docs).toMatchObject({ text: 'Docs', to: '/features' });
  expect('children' in docs ? docs.children.map(({ text, to }) => [text, to]) : undefined).toEqual([
    ['Features', '/features'],
    ['Wiki', '/wiki'],
    ['Knowledge Hub', '/knowledge-hub'],
  ]);

  const observability = nav[7];
  const children =
    'children' in observability
      ? observability.children.map(({ text, to }) => [text, to])
      : undefined;
  expect(children).toEqual([
    ['System Architecture', '/system'],
    ['Anomalies', '/anomalies'],
    ['Release Notes', '/release-notes'],
    ['Logs', '/logs'],
    ['Activity', '/activity'],
    ['Metrics', '/metrics'],
    ['Alerts', '/alerts'],
    ['Schedules', '/work/schedules'],
  ]);
  expect(children).toEqual(hubChildren.map(({ text, to }) => [text, to]));

  const infrastructure = nav[8];
  expect(infrastructure).toMatchObject({ text: 'Infrastructure', to: '/infrastructure/services' });
  expect(
    'children' in infrastructure
      ? infrastructure.children.map(({ text, to }) => [text, to])
      : undefined
  ).toEqual([
    ['Services', '/infrastructure/services'],
    ['Architecture', '/infrastructure/architecture'],
  ]);

  const work = nav[1];
  expect(work).toMatchObject({ text: 'Work', to: '/work/stories' });
  expect('children' in work ? work.children.map(({ text, to }) => [text, to]) : undefined).toEqual([
    ['Epics', '/work/epics'],
    ['Stories', '/work/stories'],
    ['Burndown', '/work/stories/burndown'],
    ['Improvements', '/work/improvements'],
    ['LLM Config', '/work/llm-config'],
    ['YouTube Script', '/work/youtube-script'],
    ['Blog Script', '/work/blog-script'],
    ['Marketing', '/work/marketing'],
    ['Page Enhancement', '/work/page-enhancement'],
  ]);

  const old = nav[9];
  expect(old).toMatchObject({ text: 'Old', to: '/about' });
  expect('children' in old ? old.children.map(({ text, to }) => [text, to]) : undefined).toEqual([
    ['About', '/about'],
    ['Analytics', '/analytics'],
    ['Sophia & QA', '/sophia-qa'],
  ]);

  const customNav = buildNav('Agent Ops');
  expect(customNav[6]).toMatchObject({ text: 'Agent Ops', to: '/agents' });
  expect(customNav[7]).toEqual(observability);
  expect(customNav[8]).toEqual(infrastructure);
});

it('links About to a live route', () => {
  const old = nav.find(({ text }) => text === 'Old');
  const about = 'children' in old ? old.children.find(({ text }) => text === 'About') : undefined;
  expect(about?.to).toBe('/about');
  expect(liveRoutes).toContain(about?.to);
});

it('links Analytics to a live route', () => {
  const old = nav.find(({ text }) => text === 'Old');
  const analytics =
    'children' in old ? old.children.find(({ text }) => text === 'Analytics') : undefined;
  expect(analytics?.to).toBe('/analytics');
  expect(liveRoutes).toContain(analytics?.to);
});

it('recognizes the Stories section including detail, but excludes similarly named paths', () => {
  expect(['/stories', '/stories/create', '/stories/COM-1124'].every(isStoriesPath)).toBe(true);
  expect(['/stories-other', '/team/product-owner/overview'].some(isStoriesPath)).toBe(false);
});

it('AI Team hub exposes every agent and role feature at a live route', () => {
  expect(AGENT_TOOLS.map(({ id, text, to }) => [id, text, to])).toEqual([
    ['code-analyst', 'Code Analyst (Apollo)', '/team/code-analyst'],
    ['apollo', 'Apollo', '/team/apollo'],
    ['product-owner', 'Product Owner', '/team/product-owner/overview'],
    ['quality-analyst', 'Quality Analyst', '/team/quality-analyst'],
    ['oracle', 'Oracle', '/team/oracle'],
    ['ux-designer', 'UX Designer', '/ux-designer'],
    ['qa', 'Q&A', '/sophia-qa?section=qa'],
    ['blog-writer', 'Blog Writer', '/agents?tab=blog-writer'],
    ['youtube-script', 'YouTube Script', '/agents?tab=youtube-script'],
    ['marketing', 'Marketing', '/leads'],
    ['seo', 'SEO', '/team/seo-agent'],
    ['content-strategist', 'Content Strategy', '/content-strategy'],
  ]);
  expect(AGENT_ROUTES).toEqual({
    ...Object.fromEntries(AGENT_TOOLS.map(({ id, to }) => [id, to])),
    sophia: '/sophia-qa?section=sophia',
  });
  for (const { id } of AGENTS) expect(AGENT_ROUTES).toHaveProperty(id);

  const toolPaths = [...AGENT_TOOLS.map(({ to }) => to), ...Object.values(AGENT_ROUTES)];
  const reachable = [
    nav[7].to,
    nav[5].to,
    '/agents/:id',
    '/screenshots',
    ...toolPaths.map(stripQuery),
  ];
  for (const to of reachable) expect(liveRoutes).toContain(to);

  const aiTeamPaths = keepPaths('AI Team');
  expect(aiTeamPaths).toEqual(
    new Set([
      '/agents',
      '/agents/:id',
      '/team',
      '/team/code-analyst',
      '/content-strategy',
      '/team/oracle',
      '/screenshots',
      '/team/seo-agent',
      '/team/quality-analyst',
      '/team/apollo',
      '/sophia-qa',
      '/ux-designer',
    ])
  );
  for (const to of aiTeamPaths) {
    expect(reachable).toContain(to);
    expect(ROUTE_REDIRECT_TABLE).not.toHaveProperty(to);
  }
});

it('Observability hub exposes every ops and monitoring route', () => {
  const childPaths = hubChildren.map(({ to }) => to);
  expect(OBSERVABILITY_HUB.to).toBe('/observability');
  const infrastructure = nav.find(({ text }) => text === 'Infrastructure');
  const infraPaths =
    infrastructure && 'children' in infrastructure
      ? infrastructure.children.map(({ to }) => to)
      : [];
  const reachable = new Set([OBSERVABILITY_HUB.to, ...childPaths, ...infraPaths]);
  expect(reachable).toEqual(keepPaths('Observability'));
  for (const to of reachable) expect(liveRoutes).toContain(to);

  const redirects = routes
    .filter((route) => route.classification === 'redirect')
    .filter((route) => route.navGroup === 'Observability');
  expect(redirects.map(({ path, target }) => [path, target])).toEqual([
    ['/services', '/infrastructure/architecture'],
  ]);
  for (const { target } of redirects) expect(reachable).toContain(stripQuery(target));
  expect(new Set(hubChildren.map(({ id }) => id)).size).toBe(hubChildren.length);
  for (const { text, description } of hubChildren) {
    expect(text.trim()).not.toBe('');
    expect(description.trim()).not.toBe('');
  }
});

it('all Epic 5 navigation routes are reachable', () => {
  const groups = ['AI Team', 'Observability', 'Product Owner', 'Stories', 'Workspace', 'Overview'];
  const epicRoutes = routes.filter(({ navGroup }) => groups.includes(navGroup));
  const redirects = epicRoutes.filter((route) => route.classification === 'redirect');
  expect(new Set(redirects.map(({ path }) => path))).toEqual(
    new Set([
      '/agents/org-chart',
      '/blog-writer',
      '/youtube-script',
      '/workflow-steps',
      '/ask',
      '/qa',
      '/services',
      '/product-owner',
      '/product-owner/backlog',
      '/product-owner/create',
      '/product-owner/readiness',
      '/product-owner/roadmap',
      '/product-owner/traceability',
      '/product-owner/coverage',
      '/product-owner/focus',
      '/stories',
    ])
  );
  expect(new Set(redirects.map(({ path }) => path))).toEqual(
    new Set(ROUTE_REDIRECTS.map(({ from }) => from))
  );
  expect(redirects).toHaveLength(ROUTE_REDIRECTS.length);
  for (const { path, target } of redirects) {
    expect(ROUTE_REDIRECT_TABLE[path], path).toBe(target);
    let destination = stripQuery(target);
    const visited = new Set([path]);
    while (Object.prototype.hasOwnProperty.call(ROUTE_REDIRECT_TABLE, destination)) {
      expect(visited, `Redirect cycle from ${path} via ${destination}`).not.toContain(destination);
      visited.add(destination);
      destination = stripQuery(ROUTE_REDIRECT_TABLE[destination]);
    }
    expect(liveRoutes).toContain(destination);
  }
  for (const { path, classification } of epicRoutes) {
    if (classification === 'keep') expect(liveRoutes).toContain(path);
  }

  expect(keepPaths('Product Owner')).toEqual(
    new Set(['/team/product-owner/overview', '/team/product-owner/epics'])
  );
  expect(keepPaths('Stories')).toEqual(
    new Set([
      '/stories/backlog',
      '/stories/create',
      '/stories/qa-review',
      '/work/stories/epics',
      '/stories/readiness',
      '/stories/retro',
      '/stories/grooming',
      '/work/stories/epics/:identifier',
      '/work/stories',
      '/work/stories/burndown',
      '/work/stories/improvements',
      '/work/stories/improvements/:id',
      '/work/improvements',
    ])
  );
  expect(keepPaths('Workspace')).toEqual(
    new Set([
      '/leads',
      '/leads/:leadId',
      '/work/messages',
      '/work/messages/:messageId',
      '/notifications',
      '/portfolio',
      '/work/epics',
      '/work/epics/:epicId',
      '/work/epics/:epicId/stories/:storyId',
      '/work/youtube-script',
      '/work/page-enhancement',
      '/work/blog-script',
      '/work/marketing',
    ])
  );
  expect(keepPaths('Overview')).toEqual(
    new Set(['/', '/about', '/analytics', '/chat', '/features', '/knowledge-hub', '/wiki'])
  );
});

it('sidebar groups do not link retired redirect sources', () => {
  const targets = [
    ...nav.flatMap((item) =>
      'children' in item ? [item.to, ...item.children.map(({ to }) => to)] : [item.to]
    ),
    ...AGENT_TOOLS.map(({ to }) => to),
    ...Object.values(AGENT_ROUTES),
    ...hubChildren.map(({ to }) => to),
  ];
  for (const to of targets) {
    if (to !== undefined) expect(ROUTE_REDIRECT_TABLE).not.toHaveProperty(stripQuery(to));
  }
});
