import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import LifecycleChecklist from '../components/LifecycleChecklist';
import { getStorySpecs, type BacklogItem } from '../lib/helios';
import StoryDetailPage from './StoryDetailPage';

const story = {
  identifier: 'COM-12',
  title: 'Standalone story',
  state: 'Todo',
  priority: 2,
  assignee: null,
  parent: 'COM-1',
  url: null,
  created_by: 'Elara',
  labels: [],
} satisfies BacklogItem;

const state = {
  backlog: [story],
  loadingBacklog: false,
  backlogLoadError: false,
  refreshBacklog: vi.fn().mockResolvedValue(undefined),
  loadDependencies: vi.fn().mockResolvedValue(undefined),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));
vi.mock('../lib/api', () => ({ submitAnswer: vi.fn() }));
vi.mock('../lib/helios', () => ({
  getStorySpecs: vi.fn(),
  setStorySpecs: vi.fn(),
}));

afterEach(cleanup);

function LocationProbe() {
  return <output>{useLocation().pathname}</output>;
}

it('exposes story fix targets and focuses editable acceptance criteria without changing routes', async () => {
  vi.mocked(getStorySpecs).mockResolvedValue({
    identifier: story.identifier,
    acceptance_criteria: '',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: null,
    completed_at: null,
  });

  const { container } = render(
    <MemoryRouter initialEntries={['/stories/COM-12']}>
      <LocationProbe />
      <Routes>
        <Route path="/stories/:identifier" element={<StoryDetailPage />} />
      </Routes>
      <LifecycleChecklist story={story} />
    </MemoryRouter>
  );

  const textarea = await screen.findByRole('textbox', { name: 'Acceptance criteria' });
  expect(textarea.id).toBe('acceptance-criteria-COM-12');
  for (const target of ['story-details', 'state', 'parent', 'created_by']) {
    expect(
      container.querySelector(`[data-lifecycle-target="${target}"]`)?.getAttribute('tabindex')
    ).toBe('-1');
  }
  const specs = screen.getByRole('heading', { name: 'Story specs' }).closest('section');
  expect(specs?.getAttribute('data-lifecycle-target')).toBe('acceptance_criteria');
  expect(specs?.getAttribute('tabindex')).toBe('-1');
  textarea.scrollIntoView = vi.fn();

  fireEvent.click(screen.getByRole('button', { name: 'Add acceptance criteria' }));

  expect(document.activeElement).toBe(textarea);
  expect(textarea.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
    block: 'center',
    behavior: 'smooth',
  });
  expect(screen.getByRole('status').textContent).toBe('/stories/COM-12');
});
