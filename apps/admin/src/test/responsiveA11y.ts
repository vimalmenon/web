import { expect } from 'vitest';

export type ClassTarget = string | Element;

const desktopFirst = /(?:^|:)max-(?:sm|md|lg|xl|2xl):/;
const bareGrid = /^grid-cols-[2-9]$/;
const fixedWidth = /(?:^|:)(?:w|min-w)-\[\d/;

export function getClassTokens(target: ClassTarget): string[] {
  const classes = typeof target === 'string' ? target : (target.getAttribute('class') ?? '');
  return classes.split(/\s+/).filter(Boolean);
}

export function findResponsiveClassViolations(target: ClassTarget): string[] {
  return getClassTokens(target).flatMap((token) => {
    const violations: string[] = [];
    if (desktopFirst.test(token)) violations.push(`desktop-first max-* override: ${token}`);
    if (bareGrid.test(token)) {
      violations.push(`bare grid-cols-N without mobile-first breakpoint: ${token}`);
    }
    if (fixedWidth.test(token)) violations.push(`fixed pixel width: ${token}`);
    return violations;
  });
}

export function expectNoResponsiveClassViolations(target: ClassTarget): void {
  const violations = findResponsiveClassViolations(target);
  if (violations.length) throw new Error(violations.join('\n'));
}

export function expectNoDesktopFirstOverrides(target: ClassTarget): void {
  expectNoMatchingClasses(target, desktopFirst, 'desktop-first max-* override');
}

export function expectNoFixedWidth(target: ClassTarget): void {
  expectNoMatchingClasses(target, fixedWidth, 'fixed pixel width');
}

function expectNoMatchingClasses(target: ClassTarget, pattern: RegExp, reason: string): void {
  const matches = getClassTokens(target).filter((token) => pattern.test(token));
  if (matches.length) throw new Error(`${reason}: ${matches.join(', ')}`);
}

function expectClass(tokens: string[], token: string): void {
  expect(tokens, `Expected class "${token}"`).toContain(token);
}

export function expectResponsiveGridClasses(
  target: ClassTarget,
  expected: Partial<Record<'base' | 'sm' | 'md' | 'lg' | 'xl' | '2xl', number>> = {}
): void {
  expectNoResponsiveClassViolations(target);
  const { base = 1, ...breakpoints } = expected;
  expect(base, 'Expected a one-column mobile-first base grid').toBe(1);
  const tokens = getClassTokens(target);
  expectClass(tokens, 'grid');
  expectClass(tokens, 'grid-cols-1');
  for (const [breakpoint, columns] of Object.entries(breakpoints)) {
    if (columns !== undefined) expectClass(tokens, `${breakpoint}:grid-cols-${columns}`);
  }
}

export function expectResponsiveWidthClasses(
  target: ClassTarget,
  options: { requireMaxWidthFull?: boolean } = {}
): void {
  expectNoResponsiveClassViolations(target);
  const tokens = getClassTokens(target);
  expectClass(tokens, 'w-full');
  if (options.requireMaxWidthFull !== false) expectClass(tokens, 'max-w-full');
}

export function expectTouchTarget(target: ClassTarget): void {
  expectClass(getClassTokens(target), 'min-h-11');
}

export function expectButtonFullWidthOnMobile(target: ClassTarget): void {
  expectNoResponsiveClassViolations(target);
  const tokens = getClassTokens(target);
  expectClass(tokens, 'w-full');
  expectClass(tokens, 'sm:w-auto');
}

export {
  expectButtonFullWidthOnMobile as expectFullWidthOnMobileButton,
  expectResponsiveGridClasses as expectMobileFirstGrid,
  expectResponsiveWidthClasses as expectWidthClasses,
};

const implicitRoles = new Map([
  ['button', 'button'],
  ['textarea', 'textbox'],
  ['select', 'combobox'],
  ['nav', 'navigation'],
  ['main', 'main'],
  ['header', 'banner'],
  ['footer', 'contentinfo'],
  ['section', 'region'],
  ['article', 'article'],
  ['aside', 'complementary'],
  ['form', 'form'],
  ['details', 'group'],
  ['summary', 'button'],
]);

// shortcut: common test roles only, use an accessibility library for computed ARIA semantics.
export function getAccessibleRole(element: Element): string | null {
  const explicit = element.getAttribute('role')?.trim();
  if (explicit) return explicit;

  const tag = element.localName;
  if (tag === 'a') return element.hasAttribute('href') ? 'link' : null;
  if (tag === 'img') return element.hasAttribute('alt') ? 'img' : null;
  if (tag === 'input') {
    const type = element.getAttribute('type')?.toLowerCase();
    if (type === 'checkbox' || type === 'radio') return type;
    if (type === 'button' || type === 'submit' || type === 'reset') return 'button';
    return 'textbox';
  }
  if (/^h[1-6]$/.test(tag)) return 'heading';
  return implicitRoles.get(tag) ?? null;
}

export function expectAccessibleRole(element: Element, expectedRole: string): void {
  expect(getAccessibleRole(element), `Expected accessible role "${expectedRole}"`).toBe(
    expectedRole
  );
}

function textOf(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function getAccessibleName(element: Element): string {
  const label = element.getAttribute('aria-label')?.trim();
  if (label) return label;

  const referencedText = element
    .getAttribute('aria-labelledby')
    ?.trim()
    .split(/\s+/)
    .map((id) => textOf(element.ownerDocument.getElementById(id)))
    .filter(Boolean)
    .join(' ');
  return referencedText || textOf(element) || element.getAttribute('title')?.trim() || '';
}

export function expectAccessibleName(element: Element, expectedName?: string): void {
  const name = getAccessibleName(element);
  expect(name, 'Expected a non-empty accessible name').not.toBe('');
  if (expectedName !== undefined) {
    expect(name, `Expected accessible name "${expectedName}"`).toBe(expectedName);
  }
}

export function expectIconOnlyControlLabel(element: Element, expectedLabel?: string): void {
  const label = element.getAttribute('aria-label')?.trim() ?? '';
  expect(label, 'Expected a non-empty aria-label on the icon-only control').not.toBe('');
  if (expectedLabel !== undefined) {
    expect(label, `Expected icon-only control aria-label "${expectedLabel}"`).toBe(expectedLabel);
  }
}

export function expectKeyboardOperable(element: Element): void {
  expect(element.matches(':disabled, [aria-disabled="true"]'), 'Expected an enabled control').toBe(
    false
  );
  expect(
    element.closest('[aria-hidden="true"]'),
    'Expected a control not hidden from assistive technology'
  ).toBeNull();

  const { body } = element.ownerDocument;
  expect(body?.contains(element), 'Expected control to be attached to document.body').toBe(true);
  const tabindex = element.getAttribute('tabindex');
  const isFocusable =
    tabindex === null
      ? element.matches('button, a[href], input:not([type="hidden"]), select, textarea, summary')
      : /^[+-]?\d+$/.test(tabindex.trim()) && Number(tabindex) >= 0;
  if (!isFocusable || !('focus' in element) || typeof element.focus !== 'function') {
    throw new Error('Expected a keyboard-focusable control');
  }

  element.focus();
  expect(element.ownerDocument.activeElement, 'Expected the control to receive focus').toBe(
    element
  );
}

export function expectVisibleFocus(target: ClassTarget): void {
  const tokens = getClassTokens(target);
  const indicator =
    /^(?:focus-visible|focus):(?:(?:ring|outline|border|bg|shadow)(?:-\S+)?|underline)$/;
  const suppression =
    /:(?:outline-(?:none|hidden|0)|ring-(?:0|offset-.+|inset)|border-0|shadow-none|bg-transparent)$/;
  expect(
    tokens.find((token) => indicator.test(token) && !suppression.test(token)),
    'Expected a visible focus indicator class'
  ).toBeDefined();
}
