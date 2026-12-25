// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
// @ts-expect-error The checked script is an intentionally dependency-free JavaScript module.
import { parseRouteSource } from '../../../../scripts/route-inventory-check.mjs';
import { LEAD_STATES } from '../lib/helios';
import { buildNav } from '../nav';
import { AGENT_TOOLS } from '../nav/hubs';

const pagesDir = path.dirname(fileURLToPath(import.meta.url));
const missingView = /kanban|business-operations/i;

it('registers the pipeline and detail pages without the missing Business Operations routes', () => {
  const app: string = fs.readFileSync(path.join(pagesDir, '../App.tsx'), 'utf8');
  expect(app).toMatch(/import\s*{\s*LeadsPage\s*}\s*from/);
  expect(app).toMatch(/import\s*{\s*LeadDetailPage\s*}\s*from/);
  expect(app).toMatch(/<Route\s+path=["']\/leads["']\s+element={<LeadsPage\s*\/>}/);
  expect(app).toMatch(/<Route\s+path=["']\/leads\/:leadId["']\s+element={<LeadDetailPage\s*\/>}/);
  const routes: string[] = parseRouteSource(app);
  expect(routes.filter((route) => missingView.test(route))).toEqual([]);
});

it('lists Marketing as the only sidebar or AI Team tool target for the pipeline', () => {
  const nav = buildNav('AI Team');
  expect(nav.map(({ text }) => text)).toEqual([
    'Overview',
    'Chat',
    'Stories',
    'Features',
    'Wiki',
    'Knowledge Hub',
    'Team',
    'About',
    'Sophia & QA',
    'AI Team',
    'Observability',
    'Infrastructure',
    'Analytics',
    'Work',
    'YouTube Script',
    'Page Enhancement',
    'Blog Script',
    'Marketing',
  ]);
  const entries = [
    ...nav.flatMap((item) => ('children' in item ? [item, ...item.children] : [item])),
    ...AGENT_TOOLS,
  ];
  expect(entries.filter(({ to }) => to === '/leads')).toEqual([
    expect.objectContaining({ id: 'marketing', text: 'Marketing', to: '/leads' }),
  ]);
  expect(entries.filter(({ to }) => to && missingView.test(to))).toEqual([]);
});

it('uses a pipeline table and lead detail state controls rather than a drag-and-drop board', () => {
  const pipeline: string = fs.readFileSync(path.join(pagesDir, 'LeadsPage.tsx'), 'utf8');
  const detail: string = fs.readFileSync(path.join(pagesDir, 'LeadDetailPage.tsx'), 'utf8');

  for (const landmark of [
    'title="Pipeline"',
    '<DataTable',
    'onRowClick',
    'StateBadge',
    'navigate(',
  ]) {
    expect(pipeline).toContain(landmark);
  }
  expect(pipeline).not.toMatch(/onDragStart|onDrop|draggable|Kanban/);
  for (const landmark of ['Change State', 'LEAD_STATES', 'State History', 'updateState']) {
    expect(detail).toContain(landmark);
  }
  const pageFiles: string[] = fs.readdirSync(pagesDir);
  expect(pageFiles.filter((name) => /kanban|business-operations/i.test(name))).toEqual([]);
  expect(pageFiles).toContain('Analytics.tsx');
});

it('lists the states available on lead detail', () => {
  expect(LEAD_STATES).toEqual(['discovery', 'contacted', 'qualified', 'won', 'not_interested']);
});

it('keeps both lead routes in the Workspace route inventory', () => {
  const {
    routes,
  }: {
    routes: { path: string; navGroup: string; classification: string; owner: string }[];
  } = JSON.parse(fs.readFileSync(path.join(pagesDir, '../../route-inventory.json'), 'utf8'));

  expect(routes).toEqual(
    expect.arrayContaining([
      { path: '/leads', navGroup: 'Workspace', classification: 'keep', owner: 'Workspace' },
      {
        path: '/leads/:leadId',
        navGroup: 'Workspace',
        classification: 'keep',
        owner: 'Workspace',
      },
    ])
  );
  expect(routes.map((route) => route.path).filter((route) => missingView.test(route))).toEqual([]);
});
