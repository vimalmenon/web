import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StoryRow } from '../components/ui/StoryRow';
import { Badge, Button, EmptyNote, ErrorNote, PageHeader } from './uiBarrel';

afterEach(cleanup);

describe('responsive and accessible compliance components', () => {
  it('gives compliance action buttons touch targets and mobile stacking classes', () => {
    render(
      <>
        <ErrorNote onRetry={() => {}}>Could not load compliance results.</ErrorNote>
        <EmptyNote actions={<Button>Clear compliance filters</Button>}>
          No compliance findings
        </EmptyNote>
        <Button aria-label="Dismiss compliance finding">
          <span aria-hidden="true">x</span>
        </Button>
      </>
    );

    const retry = screen.getByRole('button', { name: 'Retry' });
    const clear = screen.getByRole('button', { name: 'Clear compliance filters' });
    const dismiss = screen.getByRole('button', { name: 'Dismiss compliance finding' });

    for (const button of [retry, clear, dismiss]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }

    expect(dismiss.getAttribute('aria-label')).toBe('Dismiss compliance finding');
    expect(within(dismiss).getByText('x', { selector: 'span' }).getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  it('wraps long StoryRow titles and metadata badges without shrinking the structure badge', () => {
    const title =
      'A very long compliance story title that must wrap on narrow mobile viewports without overflowing';
    render(
      <StoryRow
        identifier="COM-11"
        title={title}
        structureCompliant={false}
        state="In Progress"
        priority={2}
        category="Compliance"
        createdBy="elara"
      />
    );

    const titleSpan = screen.getByText(title, { selector: 'span' });
    expect(titleSpan.classList.contains('break-words')).toBe(true);
    const titleParagraph = screen.getByText('COM-11').parentElement;
    expect(titleParagraph?.classList.contains('min-w-0')).toBe(true);
    expect(titleParagraph?.classList.contains('break-words')).toBe(true);
    expect(titleParagraph?.classList.contains('w-full')).toBe(true);

    const structureBadge = screen.getByText('Structure failed');
    expect(structureBadge.classList.contains('inline-flex')).toBe(true);
    expect(structureBadge.classList.contains('shrink-0')).toBe(true);
    expect(structureBadge.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    const detail = within(structureBadge).getByText(/story fails the structure check/, {
      selector: 'span',
    });
    expect(detail.classList.contains('sr-only')).toBe(true);

    for (const label of ['In Progress', 'High', 'Compliance', 'Created by elara']) {
      const badge = screen.getByText(label);
      expect(badge.classList.contains('max-w-full')).toBe(true);
      expect(badge.classList.contains('wrap-anywhere')).toBe(true);
      expect(badge.classList.contains('shrink-0')).toBe(false);
    }

    const badges = screen.getByText('Compliance').parentElement;
    expect(badges?.classList.contains('flex-wrap')).toBe(true);
    expect(badges?.classList.contains('min-w-0')).toBe(true);
    expect(badges?.classList.contains('break-words')).toBe(true);
  });

  it('keeps default badges from shrinking and lets wrap badges break anywhere', () => {
    render(
      <>
        <Badge>Status</Badge>
        <Badge wrap>Structure failed</Badge>
      </>
    );

    const defaultBadge = screen.getByText('Status');
    expect(defaultBadge.classList.contains('shrink-0')).toBe(true);
    expect(defaultBadge.classList.contains('wrap-anywhere')).toBe(false);

    const wrapBadge = screen.getByText('Structure failed');
    expect(wrapBadge.classList.contains('max-w-full')).toBe(true);
    expect(wrapBadge.classList.contains('wrap-anywhere')).toBe(true);
    expect(wrapBadge.classList.contains('shrink-0')).toBe(false);
  });

  it('stacks compliance state containers on mobile and lays them out in rows at sm', () => {
    render(<ErrorNote onRetry={() => {}}>Could not load compliance results.</ErrorNote>);
    const alert = screen.getByRole('alert');
    expect(alert.classList.contains('flex-col')).toBe(true);
    expect(alert.classList.contains('sm:flex-row')).toBe(true);

    render(
      <EmptyNote actions={<Button>Clear compliance filters</Button>}>
        No compliance findings
      </EmptyNote>
    );
    const actions = screen.getByRole('button', { name: 'Clear compliance filters' }).parentElement;
    expect(actions?.classList.contains('flex-col')).toBe(true);
    expect(actions?.classList.contains('sm:flex-row')).toBe(true);
  });

  it('wraps long compliance PageHeader headings', () => {
    render(
      <PageHeader
        title="Compliance overview with a very long title that must wrap"
        description="Owner compliance status"
      />
    );

    const heading = screen.getByRole('heading', { name: /Compliance overview/ });
    expect(heading.classList.contains('break-words')).toBe(true);
    expect(heading.parentElement?.classList.contains('min-w-0')).toBe(true);
  });
});
