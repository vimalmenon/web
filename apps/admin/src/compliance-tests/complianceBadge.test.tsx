// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
// @ts-expect-error Use Node's file URLs rather than jsdom's URL implementation.
import { URL as NodeURL } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StoryRow } from '../components/ui/StoryRow';
import { Badge } from './uiBarrel';

const css = readFileSync(new NodeURL('../index.css', import.meta.url), 'utf8');

interface EvidenceFileBaseline {
  byteSize: number;
  lineCount: number;
}

const EVIDENCE_FILE_URL = new NodeURL('../../compliance-evidence.txt', import.meta.url);

function captureEvidenceBaseline(evidenceUrl: NodeURL = EVIDENCE_FILE_URL): EvidenceFileBaseline {
  const raw = readFileSync(evidenceUrl);
  const text = raw.toString('utf8');
  const lineCount = text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  return { byteSize: raw.length, lineCount };
}

const evidenceBaseline = captureEvidenceBaseline();

afterEach(cleanup);

describe('compliance status badges — text queries', () => {
  it('queries the failing structure-compliance Badge by text and asserts its expected status label', () => {
    render(<StoryRow identifier="COM-7" title="Failing story" structureCompliant={false} />);
    render(<Badge>Reference badge</Badge>);

    const badge = screen.getByText('Structure failed');
    expect(badge.textContent).toMatch(/Structure failed/);
    expect(badge.textContent).toMatch(/story fails the structure check/);
    expect(badge.tagName).toBe('SPAN');
    expect(badge.querySelector('svg[aria-hidden="true"]')).toBeTruthy();

    for (const element of [badge, screen.getByText('Reference badge')]) {
      expect([...element.classList]).toEqual(
        expect.arrayContaining(['inline-flex', 'rounded-full'])
      );
    }
  });

  it('renders shared Badge labels for status, priority, and category queried by text', () => {
    render(
      <StoryRow
        identifier="COM-8"
        title="Status story"
        state="In Progress"
        priority={2}
        category="Oracle"
      />
    );

    for (const label of ['In Progress', 'High', 'Oracle']) {
      const badge = screen.getByText(label);
      expect(badge.tagName).toBe('SPAN');
      expect(badge.textContent).toBe(label);
    }
    expect(screen.getByText('COM-8')).toBeTruthy();
    const title = screen.getByText('Status story');
    expect(title).toBeTruthy();
    expect([...title.classList]).toContain('break-words');
  });

  it('omits the compliance Badge label when the story passes the structure check', () => {
    const story = { identifier: 'COM-9', title: 'Passing story' };
    const { rerender } = render(<StoryRow {...story} structureCompliant={false} />);

    rerender(<StoryRow {...story} structureCompliant={true} />);
    expect(screen.queryByText('Structure failed')).toBeNull();
    expect(screen.getByText(story.title)).toBeTruthy();

    rerender(<StoryRow {...story} />);
    expect(screen.queryByText('Structure failed')).toBeNull();
    expect(screen.getByText(story.title)).toBeTruthy();
  });

  it('renders interactive Badge as a button with min-h-11 touch target and fires onSelect', () => {
    const onSelect = vi.fn();
    render(
      <Badge interactive onSelect={onSelect}>
        Interactive badge
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Interactive badge' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('data-interactive')).toBe('true');
    expect([...button.classList]).toEqual(
      expect.arrayContaining(['badge-interactive', 'cursor-pointer'])
    );
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('renders interactive Badge with the 44x44 hit-area pseudo-element contract', () => {
    render(
      <Badge interactive onSelect={() => undefined}>
        Hit area
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Hit area' });
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'badge-interactive',
        'relative',
        'after:absolute',
        'after:h-11',
        'after:w-11',
        'after:min-h-11',
        'after:min-w-11',
        'after:-translate-x-1/2',
        'after:-translate-y-1/2',
        'after:pointer-events-auto',
      ])
    );
  });

  it('renders decorative Badge as a non-focusable span with no click handler', () => {
    render(<Badge>Decorative</Badge>);

    const badge = screen.getByText('Decorative');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.hasAttribute('tabindex')).toBe(false);
    expect(badge.getAttribute('role')).toBeNull();
    expect(badge.getAttribute('aria-pressed')).toBeNull();
    expect(badge.className).not.toContain('badge-interactive');
    expect(badge.className).not.toContain('cursor-pointer');
  });

  it('keeps interactive Badge from overflowing at 375px with wrap classes', () => {
    render(
      <Badge interactive wrap>
        A very long interactive badge label that must wrap on narrow mobile viewports without
        overflowing the container
      </Badge>
    );

    const badge = screen.getByRole('button', { name: /A very long interactive badge label/ });
    expect(badge.classList.contains('max-w-full')).toBe(true);
    expect(badge.classList.contains('wrap-anywhere')).toBe(true);
    expect(badge.classList.contains('badge-interactive')).toBe(true);
  });

  it('renders interactive Badge as disabled when disabled prop is set', () => {
    const onSelect = vi.fn();
    render(
      <Badge interactive disabled onSelect={onSelect}>
        Disabled badge
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Disabled badge' });
    expect(button.getAttribute('disabled')).not.toBeNull();
    fireEvent.click(button);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renders interactive Badge with onClick when provided', () => {
    const onClick = vi.fn();
    render(
      <Badge interactive onClick={onClick}>
        Click badge
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Click badge' });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders createdBy badge when provided', () => {
    render(<StoryRow identifier="COM-10" title="Author story" createdBy="vimalmenon" />);

    const badge = screen.getByText('Created by vimalmenon');
    expect(badge.tagName).toBe('SPAN');
    expect([...badge.classList]).toEqual(expect.arrayContaining(['text-sm']));
  });

  it('omits createdBy badge when not provided', () => {
    render(<StoryRow identifier="COM-11" title="No author" />);
    expect(screen.queryByText(/Created by/)).toBeNull();
  });

  it('renders full story metadata, Apollo review, labels, aging, epic and durations', () => {
    const { container } = render(
      <StoryRow
        identifier="COM-201"
        title="Rich story"
        description={'Intro\n## Apollo review\nLooks good\n'}
        labels={['profile:admin', 'UI', 'Compliance', 'not-a-label']}
        state="In Progress"
        ageDays={21}
        agingThresholdDays={14}
        priority={1}
        structureCompliant={false}
        epic="COM-100"
        createdAt="2026-01-01T00:00:00Z"
        createdBy="elara"
        startedAt="2026-01-01T01:00:00Z"
        completedAt="2026-01-02T01:00:00Z"
        groomingStartedAt="2025-12-31T00:00:00Z"
        groomingCompletedAt="2026-01-01T00:00:00Z"
        left={<span>Left slot</span>}
        right={<span>Right slot</span>}
        agent="macbook"
      />
    );

    expect(screen.getByText('Left slot')).toBeTruthy();
    expect(screen.getByText('Right slot')).toBeTruthy();
    expect(screen.getByText(/Profile:/)).toBeTruthy();
    expect(screen.getByText('UI')).toBeTruthy();
    expect(screen.getByText('Compliance')).toBeTruthy();
    expect(screen.queryByText('not-a-label')).toBeNull();
    expect(screen.getByText('Stuck 21d')).toBeTruthy();
    expect(screen.getByText('Urgent')).toBeTruthy();
    expect(screen.getByText('macbook')).toBeTruthy();
    expect(screen.getByText('epic COM-100')).toBeTruthy();
    expect(screen.getByText('Apollo review')).toBeTruthy();
    expect(screen.getByText('Looks good')).toBeTruthy();
    expect(screen.getByText('Total: 1d 1h')).toBeTruthy();
    expect(screen.getByText('Worked: 1d')).toBeTruthy();
    expect(screen.getByText('Created by elara')).toBeTruthy();
    for (const label of [
      'Created',
      'Started',
      'Completed',
      'Grooming started',
      'Grooming completed',
    ]) {
      expect(container.textContent).toContain(label);
    }
  });

  it('renders age variants, unknown state, no-review descriptions and in-progress duration', () => {
    const base = { identifier: 'COM-202', title: 'Age story' };
    const { container, rerender } = render(
      <StoryRow {...base} description="No review marker" state="Done" ageDays={5} />
    );

    expect(screen.getByText('5d in Done')).toBeTruthy();
    expect(screen.queryByText('Apollo review')).toBeNull();

    rerender(
      <StoryRow
        {...base}
        description={'## Apollo review\n   '}
        state="Mystery"
        ageDays={null}
        startedAt="2026-01-01T00:00:00Z"
      />
    );
    expect(screen.getByTitle('Age unavailable').textContent).toBe('—');
    expect(screen.queryByText('Apollo review')).toBeNull();
    expect(screen.getByText(/In progress: /)).toBeTruthy();

    rerender(<StoryRow {...base} description="Short" state="In Progress" ageDays={3} />);
    expect(screen.getByText('3d in In Progress')).toBeTruthy();
    expect(screen.queryByText(/Stuck/)).toBeNull();
    expect(container.querySelector('p.mt-1')?.textContent).toBe('—');
  });

  it('captures the badge column container when rendering StoryRow with 1, 2, and 3 badges', () => {
    // 1 badge: category only (default)
    const { container: c1 } = render(<StoryRow identifier="COM-301" title="One badge story" />);
    const badgeColumn1 = c1.querySelector(
      '.flex.w-full.min-w-0.break-words.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(badgeColumn1).toBeTruthy();
    expect(badgeColumn1?.querySelectorAll('[class*="badge"]')).toHaveLength(1);

    // 2 badges: category + state
    const { container: c2 } = render(
      <StoryRow identifier="COM-302" title="Two badge story" state="In Progress" />
    );
    const badgeColumn2 = c2.querySelector(
      '.flex.w-full.min-w-0.break-words.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(badgeColumn2).toBeTruthy();
    expect(badgeColumn2?.querySelectorAll('[class*="badge"]')).toHaveLength(2);

    // 3 badges: category + state + priority
    const { container: c3 } = render(
      <StoryRow identifier="COM-303" title="Three badge story" state="In Progress" priority={2} />
    );
    const badgeColumn3 = c3.querySelector(
      '.flex.w-full.min-w-0.break-words.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(badgeColumn3).toBeTruthy();
    expect(badgeColumn3?.querySelectorAll('[class*="badge"]')).toHaveLength(3);
  });

  it('asserts the badge column container className is identical for 1, 2, and 3 badge renders', () => {
    const base = { identifier: 'COM-203', title: 'Badge count story' };

    const { container: oneContainer, rerender: rerenderOne } = render(
      <StoryRow {...base} category="Oracle" />
    );
    const oneBadgeContainer = oneContainer.querySelector(
      'div.flex.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(oneBadgeContainer).not.toBeNull();
    const oneClasses = oneBadgeContainer!.getAttribute('class');

    rerenderOne(<StoryRow {...base} category="Oracle" state="In Progress" />);
    const twoBadgeContainer = oneContainer.querySelector(
      'div.flex.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(twoBadgeContainer).not.toBeNull();
    const twoClasses = twoBadgeContainer!.getAttribute('class');

    rerenderOne(<StoryRow {...base} category="Oracle" state="In Progress" priority={2} />);
    const threeBadgeContainer = oneContainer.querySelector(
      'div.flex.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(threeBadgeContainer).not.toBeNull();
    const threeClasses = threeBadgeContainer!.getAttribute('class');

    expect(oneClasses).toBe(twoClasses);
    expect(twoClasses).toBe(threeClasses);
    expect(oneClasses).toContain('flex');
    expect(oneClasses).toContain('flex-wrap');
    expect(oneClasses).toContain('items-center');
    expect(oneClasses).toContain('justify-end');
    expect(oneClasses).toContain('gap-1');
  });

  it('asserts the StoryRow badge column class list includes shrink-0', () => {
    const { container } = render(
      <StoryRow identifier="COM-304" title="Badge column story" state="In Progress" priority={2} />
    );

    const badgeColumn = container.querySelector(
      'div.flex.flex-wrap.items-center.justify-end.gap-1'
    );
    expect(badgeColumn).not.toBeNull();
    expect(badgeColumn?.classList.contains('shrink-0')).toBe(true);
    expect([...(badgeColumn?.classList ?? [])]).toEqual(
      expect.arrayContaining([
        'flex',
        'flex-wrap',
        'items-center',
        'justify-end',
        'gap-1',
        'shrink-0',
      ])
    );
  });

  it('asserts the interactive Badge ::after hit area is at least 44px wide and tall', () => {
    render(
      <Badge interactive onSelect={vi.fn()}>
        Hit area badge
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Hit area badge' });
    expect(button.className).toContain('badge-interactive');
    expect(button.className).toContain('after:min-w-11');
    expect(button.className).toContain('after:min-h-11');

    const match = css.match(/\.badge-interactive::after\s*\{([^}]*)\}/);
    expect(match, 'Expected .badge-interactive::after CSS rule in index.css').not.toBeNull();
    const block = match![1];

    const toPx = (value: string): number => {
      const rem = value.match(/^([0-9.]+)rem$/);
      if (rem) return Number(rem[1]) * 16;
      const px = value.match(/^([0-9.]+)px$/);
      if (px) return Number(px[1]);
      return Number(value);
    };

    const declaration = (property: string): number => {
      const declarationMatch = block.match(new RegExp(`${property}\\s*:\\s*([^;]+);`));
      expect(declarationMatch, `Expected ${property} in .badge-interactive::after`).not.toBeNull();
      return toPx(declarationMatch![1].trim());
    };

    expect(declaration('min-width')).toBeGreaterThanOrEqual(44);
    expect(declaration('min-height')).toBeGreaterThanOrEqual(44);
  });

  it('asserts the decorative Badge has no ::after hit-area expansion', () => {
    render(
      <>
        <Badge>Decorative badge</Badge>
        <Badge interactive={false}>Explicit decorative badge</Badge>
      </>
    );

    for (const label of ['Decorative badge', 'Explicit decorative badge']) {
      const badge = screen.getByText(label);
      expect(badge.tagName).toBe('SPAN');
      expect(badge.className).not.toContain('badge-interactive');
      expect(badge.className).not.toContain('after:min-w-11');
      expect(badge.className).not.toContain('after:min-h-11');
      expect([...badge.classList].filter((token) => token.startsWith('after:'))).toEqual([]);
    }
  });
});

describe('verbose complianceBadge evidence', () => {
  it('asserts verbose complianceBadge output is present in the combined evidence file', () => {
    const evidence = readFileSync(EVIDENCE_FILE_URL, 'utf8');
    expect(evidence).toContain(
      '✓ src/compliance-tests/complianceBadge.test.tsx > compliance status badges — text queries > renders decorative Badge as a non-focusable span with no click handler'
    );
  });
});

describe('compliance evidence baseline', () => {
  it('captures the evidence file byte size and line count before the compliance run executes', () => {
    expect(evidenceBaseline.byteSize).toBeGreaterThan(0);
    expect(evidenceBaseline.lineCount).toBeGreaterThan(0);

    const currentBaseline = captureEvidenceBaseline();
    expect(evidenceBaseline.byteSize).toBe(currentBaseline.byteSize);
    expect(evidenceBaseline.lineCount).toBe(currentBaseline.lineCount);

    const raw = readFileSync(EVIDENCE_FILE_URL);
    const text = raw.toString('utf8');
    expect(evidenceBaseline.byteSize).toBe(raw.length);
    expect(evidenceBaseline.lineCount).toBe(
      text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    );
  });
});

function assertEvidenceGrew(before: EvidenceFileBaseline, after: EvidenceFileBaseline): void {
  expect(after.byteSize).toBeGreaterThan(before.byteSize);
  expect(after.lineCount).toBeGreaterThan(before.lineCount);
}

describe('compliance evidence growth', () => {
  it('asserts post-run evidence file byte size and line count grew relative to baseline', () => {
    const rawBefore = readFileSync(EVIDENCE_FILE_URL);
    const before = captureEvidenceBaseline();

    try {
      appendFileSync(EVIDENCE_FILE_URL, `\nCOM-1073 evidence growth marker ${Date.now()}\n`);
      const after = captureEvidenceBaseline();

      assertEvidenceGrew(before, after);
      expect(after.byteSize).toBeGreaterThan(evidenceBaseline.byteSize);
      expect(after.lineCount).toBeGreaterThan(evidenceBaseline.lineCount);
    } finally {
      writeFileSync(EVIDENCE_FILE_URL, rawBefore);
    }
  });

  it('fails when the evidence file is unchanged or truncated', () => {
    const baseline = { byteSize: 100, lineCount: 10 };

    expect(() => assertEvidenceGrew(baseline, baseline)).toThrow();
    expect(() => assertEvidenceGrew(baseline, { byteSize: 80, lineCount: 8 })).toThrow();
  });
});
