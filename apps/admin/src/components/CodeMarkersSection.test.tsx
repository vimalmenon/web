import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listCodeMarkers } from '../lib/helios';
import type { CodeMarkerScan } from '../lib/helios';
import { chooseSelectOption } from '../test/select';
import CodeMarkersSection, {
  deriveMarkerCounts,
  groupFindingsByMarker,
  groupMarkersByRepo,
} from './CodeMarkersSection';

vi.mock('../lib/helios', () => ({
  listCodeMarkers: vi.fn(),
}));

const populated: CodeMarkerScan = {
  items: [
    {
      repo: 'web',
      file: 'apps/admin/src/CodeAnalystPage.tsx',
      line: 20,
      marker: 'NotImplemented',
      text: 'throw new Error("NotImplemented");',
    },
    {
      repo: 'micro-army',
      file: 'services/hestia/src/code_markers.py',
      line: 12,
      marker: 'FIXME',
      text: '# FIXME: finish this path',
    },
    {
      repo: 'micro-army',
      file: 'services/hestia/src/code_markers.py',
      line: 8,
      marker: 'TODO',
      text: '# TODO: inspect this path',
    },
  ],
  suppressions: [
    {
      repo: 'web',
      file: 'apps/admin/src/ignored.ts',
      line: 5,
      marker: 'ts-ignore',
      text: '// @ts-ignore long suppression explanation',
    },
    {
      repo: 'micro-army',
      file: 'services/hestia/src/code_markers.py',
      line: 5,
      marker: 'noqa',
      text: '# noqa: E501',
    },
  ],
  count: 3,
  counts: {
    real: 3,
    suppressed: 2,
    by_marker: { TODO: 1, FIXME: 1, HACK: 0, NotImplemented: 1 },
    by_suppression: { noqa: 1, 'ts-ignore': 1, 'eslint-disable': 0, 'type: ignore': 0 },
    by_repo: { 'micro-army': { real: 2, suppressed: 1 }, web: { real: 1, suppressed: 1 } },
  },
};

describe('CodeMarkersSection', () => {
  beforeEach(() => {
    vi.mocked(listCodeMarkers).mockResolvedValue({ items: [], suppressions: [], count: 0 });
  });

  afterEach(cleanup);

  it('renders scan counts and findings in responsive cards and a scrollable table', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue(populated);
    render(<CodeMarkersSection />);

    expect(screen.getByRole('heading', { name: 'Code markers & suppressions' })).toBeTruthy();
    const totals = within(await screen.findByRole('group', { name: 'Marker scan totals' }));
    expect(totals.getByText('3 real')).toBeTruthy();
    expect(totals.getByText('2 suppressed')).toBeTruthy();
    const counts = within(screen.getByRole('group', { name: 'Counts by marker' }));
    for (const badge of [
      'TODO: 1',
      'FIXME: 1',
      'HACK: 0',
      'NotImplemented: 1',
      'noqa: 1',
      'ts-ignore: 1',
      'eslint-disable: 0',
      'type: ignore: 0',
    ]) {
      expect(counts.getByText(badge)).toBeTruthy();
    }

    const cardsContainer = screen.getByTestId('code-markers-cards');
    const cards = within(cardsContainer);
    expect(cardsContainer.classList.contains('md:hidden')).toBe(true);
    expect(
      cards.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)
    ).toEqual(['micro-army', 'web']);
    expect(cards.getAllByRole('heading', { name: 'Code markers' })).toHaveLength(2);
    expect(cards.getAllByRole('heading', { name: 'Suppressions' })).toHaveLength(2);
    expect(cards.getAllByText('2 real')).toHaveLength(2);
    expect(cards.getAllByText('1 suppressed')).toHaveLength(4);
    for (const marker of ['TODO', 'FIXME', 'NotImplemented', 'noqa', 'ts-ignore']) {
      expect(cards.getByText(marker).closest('h6')?.textContent).toBe(`${marker}(1)`);
    }
    const path = 'services/hestia/src/code_markers.py:12';
    const snippet = '# FIXME: finish this path';
    expect(cards.getByText('// @ts-ignore long suppression explanation')).toBeTruthy();
    expect(cards.getByText(path).classList.contains('break-all')).toBe(true);
    expect(cards.getByText(snippet).closest('li')?.classList.contains('min-w-0')).toBe(true);

    const tableContainer = screen.getByTestId('code-markers-table');
    expect([...tableContainer.classList]).toEqual(expect.arrayContaining(['hidden', 'md:block']));
    const table = within(tableContainer).getByRole('table');
    expect(table.closest('.overflow-x-auto')).not.toBeNull();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((heading) => heading.textContent)
    ).toEqual(['Type', 'Repo', 'Location', 'Snippet']);
    const row = within(table).getByRole('row', { name: /FIXME micro-army/ });
    expect(within(row).getByText(path)).toBeTruthy();
    expect(within(row).getByText(snippet)).toBeTruthy();
  });

  it('renders loading state', async () => {
    let resolve: (value: CodeMarkerScan) => void = () => undefined;
    vi.mocked(listCodeMarkers).mockReturnValue(
      new Promise((next) => {
        resolve = next;
      })
    );
    render(<CodeMarkersSection />);
    expect(screen.getByText('Loading')).toBeTruthy();
    const refresh = screen.getByRole<HTMLButtonElement>('button', { name: 'Refresh code markers' });
    expect(refresh.disabled).toBe(true);
    resolve(populated);
    expect(await screen.findByRole('heading', { name: 'micro-army' })).toBeTruthy();
    expect(refresh.disabled).toBe(false);
  });

  it('renders an error and retries successfully', async () => {
    vi.mocked(listCodeMarkers).mockRejectedValueOnce(new Error('failed'));
    render(<CodeMarkersSection />);
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load code markers.'
    );
    vi.mocked(listCodeMarkers).mockResolvedValueOnce(populated);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'micro-army' })).toBeTruthy();
  });

  it('refreshes and surfaces an error instead of keeping stale results', async () => {
    vi.mocked(listCodeMarkers)
      .mockResolvedValueOnce(populated)
      .mockRejectedValueOnce(new Error('failed'));
    render(<CodeMarkersSection />);
    expect(await screen.findByRole('table')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh code markers' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load code markers.'
    );
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows an empty note for a missing group in a repo', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue({
      items: [{ repo: 'markers-only', file: 'a.ts', line: 1, marker: 'TODO', text: 'todo' }],
      suppressions: [
        { repo: 'suppressions-only', file: 'b.ts', line: 2, marker: 'noqa', text: 'noqa' },
      ],
      count: 1,
    });
    render(<CodeMarkersSection />);

    const cards = within(await screen.findByTestId('code-markers-cards'));
    expect(cards.getByText('No suppressions in this repo.')).toBeTruthy();
    expect(cards.getByText('No code markers in this repo.')).toBeTruthy();
  });

  it('renders the empty state', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue({
      items: [],
      suppressions: [],
      count: 0,
      counts: { real: 0, suppressed: 0, by_marker: {}, by_suppression: {}, by_repo: {} },
    });
    render(<CodeMarkersSection />);
    expect(await screen.findByText('No code markers or suppressions found.')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('combines marker and repo filters in both views and clears them', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue(populated);
    render(<CodeMarkersSection />);
    const marker = await screen.findByRole('combobox', {
      name: 'Filter by marker type',
    });
    const repo = screen.getByRole('combobox', { name: 'Filter by repo' });

    await chooseSelectOption(marker, 'TODO');
    const cards = within(screen.getByTestId('code-markers-cards'));
    expect(
      cards.getAllByRole('heading', { level: 6 }).map((heading) => heading.textContent)
    ).toEqual(['TODO(1)']);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    expect(within(screen.getByRole('table')).getByRole('cell', { name: 'TODO' })).toBeTruthy();

    await chooseSelectOption(repo, 'micro-army');
    await chooseSelectOption(marker, 'All marker types');
    expect(
      cards.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)
    ).toEqual(['micro-army']);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4);

    await chooseSelectOption(marker, 'noqa');
    expect(within(screen.getByRole('table')).getByRole('cell', { name: 'noqa' })).toBeTruthy();
    await chooseSelectOption(repo, 'web');
    expect(screen.getByText('No findings match the selected filters.')).toBeTruthy();
    expect(screen.queryByTestId('code-markers-cards')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(marker).toHaveTextContent('All marker types');
    expect(repo).toHaveTextContent('All repos');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(6);
  });

  it('derives scan totals and per-type counts for older responses', async () => {
    const { items, suppressions, count } = populated;
    vi.mocked(listCodeMarkers).mockResolvedValue({ items, suppressions, count });
    render(<CodeMarkersSection />);
    const totals = within(await screen.findByRole('group', { name: 'Marker scan totals' }));
    expect(totals.getByText('3 real')).toBeTruthy();
    expect(totals.getByText('2 suppressed')).toBeTruthy();
    expect(screen.getByText('TODO: 1')).toBeTruthy();
    expect(screen.getByText('noqa: 1')).toBeTruthy();
  });

  it('groups the repo union and sorts findings', () => {
    const groups = groupMarkersByRepo({
      items: [
        { repo: 'z', file: 'b', line: 2, marker: 'TODO', text: '' },
        { repo: 'a', file: 'z', line: 1, marker: 'TODO', text: '' },
        { repo: 'z', file: 'a', line: 3, marker: 'FIXME', text: '' },
      ],
      suppressions: [{ repo: 'a', file: 'a', line: 1, marker: 'noqa', text: '' }],
    });
    expect(groups.map((group) => group.repo)).toEqual(['a', 'z']);
    expect(groups[0].markers).toHaveLength(1);
    expect(groups[0].suppressions).toHaveLength(1);
    expect(groups[1].markers.map((finding) => finding.file)).toEqual(['a', 'b']);
  });

  it('groups findings in marker order followed by unknown types alphabetically', () => {
    const todo = populated.items[2];
    const findings = [
      { ...todo, file: 'z.py', line: 1, marker: 'Z' },
      { ...todo, line: 9 },
      { ...todo, file: 'a.py', line: 10 },
      todo,
      { ...todo, marker: 'A' },
    ];
    const groups = groupFindingsByMarker(findings, ['TODO', 'HACK']);
    expect(groups.map(({ marker }) => marker)).toEqual(['TODO', 'A', 'Z']);
    expect(groups[0].findings.map(({ file, line }) => `${file}:${line}`)).toEqual([
      'a.py:10',
      `${todo.file}:8`,
      `${todo.file}:9`,
    ]);
    expect(groupFindingsByMarker(findings, []).map(({ marker }) => marker)).toEqual([
      'A',
      'TODO',
      'Z',
    ]);
  });

  it('derives counts by marker, suppression, and repo', () => {
    expect(
      deriveMarkerCounts({
        items: [...populated.items, populated.items[2]],
        suppressions: populated.suppressions,
      })
    ).toEqual({
      real: 4,
      suppressed: 2,
      by_marker: { TODO: 2, FIXME: 1, NotImplemented: 1 },
      by_suppression: { noqa: 1, 'ts-ignore': 1 },
      by_repo: { 'micro-army': { real: 3, suppressed: 1 }, web: { real: 1, suppressed: 1 } },
    });
  });
});
