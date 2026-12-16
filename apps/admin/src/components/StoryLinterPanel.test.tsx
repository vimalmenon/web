import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import StoryLinterPanel from './StoryLinterPanel';

const conformantDraft = {
  title: 'Audit log',
  description: `## 1. Context
Users need audit history.
## 2. Acceptance Criteria
The API returns HTTP 200 with the saved value.
## 3. Test Plan
Run unit tests.
## 4. Definition of Done
Tests pass.
## 5. Dependencies
None`,
};

const renderPanel = (draft = conformantDraft, props = {}) =>
  render(
    <MemoryRouter>
      <StoryLinterPanel draft={draft} {...props} />
    </MemoryRouter>
  );

afterEach(cleanup);

describe('StoryLinterPanel', () => {
  it('renders all sections and a conformant result', () => {
    renderPanel();

    expect(screen.getByText('Story conformance')).toBeTruthy();
    expect(screen.getByText('0 issues')).toBeTruthy();
    for (const section of [
      'Context',
      'Acceptance Criteria',
      'Test Plan',
      'Definition of Done',
      'Dependencies',
    ]) {
      expect(screen.getByText(section)).toBeTruthy();
    }
    expect(screen.getAllByText('Pass')).toHaveLength(5);
    expect(
      screen.getByText('All required sections are present and acceptance criteria are testable.')
    ).toBeTruthy();
  });

  it('shows missing-section guidance without blocking submission', () => {
    renderPanel({
      ...conformantDraft,
      description: conformantDraft.description.replace('## 3. Test Plan\nRun unit tests.\n', ''),
    });

    expect(screen.getByText('Missing required section: Test Plan')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'View template guidance for Test Plan' })
        .getAttribute('href')
    ).toBe('/wiki?article=pm-story-template');
    expect(screen.getByRole('link', { name: 'View template guidance' })).toBeTruthy();
    expect(screen.getByText('You can still submit — resolve these hints when ready.')).toBeTruthy();
  });

  it('highlights vague acceptance criteria and shows rewrites', () => {
    renderPanel({
      ...conformantDraft,
      description: conformantDraft.description.replace(
        'The API returns HTTP 200 with the saved value.',
        'The page works correctly and is user-friendly.'
      ),
    });

    expect(screen.getByText('Acceptance Criteria').parentElement?.textContent).toContain('Fail');
    expect(document.querySelectorAll('mark')).toHaveLength(2);
    expect(screen.getAllByText('Vague phrase')).toHaveLength(2);
    expect(
      screen.getByText(
        /State the exact observable result \(e\.g\. 'returns HTTP 200 with the saved value'\)\./
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Name the observable usability criterion \(e\.g\. 'labels every control and supports keyboard navigation'\)\./
      )
    ).toBeTruthy();
  });

  it('fails soft when the linter throws', () => {
    renderPanel(conformantDraft, {
      lint: () => {
        throw new Error('linter unavailable');
      },
    });

    expect(screen.getByRole('alert').textContent).toContain(
      'Story linter is unavailable — you can still submit this draft.'
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
