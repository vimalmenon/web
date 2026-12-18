import { expect } from 'vitest';

export const RESPONSIVE_GRID_CLASSES = ['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3'] as const;

/** Asserts one column on mobile and the expected column counts at wider breakpoints. */
export function assertResponsiveGrid(element: HTMLElement): void {
  for (const cls of RESPONSIVE_GRID_CLASSES) {
    expect(element.classList.contains(cls), `Expected grid class "${cls}"`).toBe(true);
  }

  const bareGridClass = new RegExp('^grid-cols-[' + '2-9]$');
  expect(
    Array.from(element.classList).some((cls) => bareGridClass.test(cls)),
    'Expected no unprefixed multi-column grid class'
  ).toBe(false);
}

/** Asserts that the element fills or is capped at its container's width. */
export function assertFullWidth(element: HTMLElement): void {
  expect(
    element.classList.contains('w-full') || element.classList.contains('max-w-full'),
    'Expected "w-full" or "max-w-full"'
  ).toBe(true);
}

/** Asserts that neither the element nor its descendants set a fixed pixel width or minimum width. */
export function assertNoFixedWidths(element: HTMLElement): void {
  const fixedWidth = new RegExp('^(?:min-)?w-\\[' + '\\d+px\\]$');
  for (const node of [element, ...Array.from(element.querySelectorAll('*'))]) {
    for (const cls of Array.from(node.classList)) {
      expect(fixedWidth.test(cls), `${node.tagName} has fixed width class "${cls}"`).toBe(false);
    }
  }
}
