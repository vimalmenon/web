import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listCodeMarkers } from '../lib/helios';
import type { CodeMarkerScan } from '../lib/helios';
import CodeMarkersSection, { groupMarkersByRepo } from './CodeMarkersSection';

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
};

describe('CodeMarkersSection', () => {
  beforeEach(() => {
    vi.mocked(listCodeMarkers).mockResolvedValue({ items: [], suppressions: [], count: 0 });
  });

  afterEach(cleanup);

  it('renders sorted repos, findings, counts, and empty groups', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue(populated);
    render(<CodeMarkersSection />);

    expect(
      await screen.findByRole('heading', { name: 'Code markers & suppressions' })
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'micro-army' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'web' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { name: 'Code markers' })).toHaveLength(2);
    expect(screen.getAllByRole('heading', { name: 'Suppressions' })).toHaveLength(2);
    expect(screen.getAllByText('2 markers')).toHaveLength(2);
    expect(screen.getAllByText('1 suppression')).toHaveLength(4);
    for (const marker of ['TODO', 'FIXME', 'NotImplemented', 'noqa', 'ts-ignore']) {
      expect(screen.getByText(marker)).toBeTruthy();
    }
    expect(screen.getByText('services/hestia/src/code_markers.py:12')).toBeTruthy();
    expect(screen.getByText('# FIXME: finish this path')).toBeTruthy();
    expect(screen.getByText('// @ts-ignore long suppression explanation')).toBeTruthy();
    expect(screen.getByText('services/hestia/src/code_markers.py:12').className).toContain(
      'break-all'
    );
    expect(screen.getByText('# FIXME: finish this path').closest('li')?.className).toContain(
      'min-w-0'
    );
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
    resolve(populated);
    expect(await screen.findByText('micro-army')).toBeTruthy();
  });

  it('renders an error and retries successfully', async () => {
    vi.mocked(listCodeMarkers).mockRejectedValueOnce(new Error('failed'));
    render(<CodeMarkersSection />);
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load code markers.'
    );
    vi.mocked(listCodeMarkers).mockResolvedValueOnce(populated);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('micro-army')).toBeTruthy();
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

    expect(await screen.findByText('No suppressions in this repo.')).toBeTruthy();
    expect(screen.getByText('No code markers in this repo.')).toBeTruthy();
  });

  it('renders the empty state', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue({ items: [], suppressions: [], count: 0 });
    render(<CodeMarkersSection />);
    expect(await screen.findByText('No code markers or suppressions found.')).toBeTruthy();
  });

  it('groups the repo union and sorts findings', () => {
    const groups = groupMarkersByRepo({
      items: [
        { repo: 'z', file: 'b', line: 2, marker: 'TODO', text: '' },
        { repo: 'a', file: 'z', line: 1, marker: 'TODO', text: '' },
        { repo: 'z', file: 'a', line: 3, marker: 'FIXME', text: '' },
      ],
      suppressions: [{ repo: 'a', file: 'a', line: 1, marker: 'noqa', text: '' }],
      count: 3,
    });
    expect(groups.map((group) => group.repo)).toEqual(['a', 'z']);
    expect(groups[0].markers).toHaveLength(1);
    expect(groups[0].suppressions).toHaveLength(1);
    expect(groups[1].markers.map((finding) => finding.file)).toEqual(['a', 'b']);
  });
});
