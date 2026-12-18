import { afterEach, describe, expect, it } from 'vitest';
import {
  expectAccessibleName,
  expectAccessibleRole,
  expectButtonFullWidthOnMobile,
  expectFullWidthOnMobileButton,
  expectIconOnlyControlLabel,
  expectKeyboardOperable,
  expectMobileFirstGrid,
  expectNoDesktopFirstOverrides,
  expectNoFixedWidth,
  expectNoResponsiveClassViolations,
  expectResponsiveGridClasses,
  expectResponsiveWidthClasses,
  expectTouchTarget,
  expectVisibleFocus,
  expectWidthClasses,
  findResponsiveClassViolations,
  getAccessibleName,
  getAccessibleRole,
  getClassTokens,
} from './responsiveA11y';

afterEach(() => {
  document.body.innerHTML = '';
});

const grid = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
const button = 'inline-flex min-h-11 w-full items-center sm:w-auto';

describe('responsive class checks', () => {
  it('reads whitespace-separated classes from strings and elements', () => {
    const element = document.createElement('div');
    expect(getClassTokens(element)).toEqual([]);
    expect(getClassTokens(' \n\t ')).toEqual([]);
    element.className = ' grid\n grid-cols-1\t';
    expect(getClassTokens(element)).toEqual(['grid', 'grid-cols-1']);
    expect(getClassTokens(element.className)).toEqual(['grid', 'grid-cols-1']);
  });

  it('allows mobile-first grids, flexible widths, and maximum widths', () => {
    const classes = `${grid} ${button} max-w-full max-w-[60ch] min-w-0`;
    expect(findResponsiveClassViolations(classes)).toEqual([]);
    expectNoResponsiveClassViolations(classes);
  });

  it.each([
    ['grid-cols-3', 'bare grid-cols-N'],
    ['max-md:grid-cols-2', 'desktop-first max-* override'],
    ['max-sm:w-full', 'desktop-first max-* override'],
    ['sm:max-lg:hidden', 'desktop-first max-* override'],
    ['w-[320px]', 'fixed pixel width'],
    ['min-w-[240px]', 'fixed pixel width'],
    ['sm:min-w-[12rem]', 'fixed pixel width'],
  ])('reports %s as a responsive violation', (token, reason) => {
    expect(findResponsiveClassViolations(token)).toEqual([expect.stringContaining(reason)]);
    expect(() => expectNoResponsiveClassViolations(token)).toThrow(token);
  });

  it('reports both violations when a token has a desktop-first variant and a fixed width', () => {
    const token = 'lg:max-xl:w-[320px]';
    expect(findResponsiveClassViolations(token)).toEqual([
      `desktop-first max-* override: ${token}`,
      `fixed pixel width: ${token}`,
    ]);
  });

  it('checks desktop-first overrides independently of other violations', () => {
    expectNoDesktopFirstOverrides('max-w-full grid-cols-3 w-[320px]');
    expect(() => expectNoDesktopFirstOverrides('sm:max-2xl:hidden')).toThrow('sm:max-2xl:hidden');
  });

  it('checks fixed widths independently of other violations', () => {
    expectNoFixedWidth(`${button} max-w-full max-w-[60ch] max-sm:hidden`);
    expect(() => expectNoFixedWidth('w-[320px]')).toThrow('w-[320px]');
    expect(() => expectNoFixedWidth('min-w-[100px]')).toThrow('min-w-[100px]');
  });
});

describe('mobile-first layouts and touch targets', () => {
  it('checks a grid and its exact expected breakpoint tokens', () => {
    const element = document.createElement('div');
    element.className = grid;
    expectResponsiveGridClasses(grid);
    expectResponsiveGridClasses(element);
    expectMobileFirstGrid(element, { base: 1, sm: 2, lg: 3 });
    expect(() => expectResponsiveGridClasses(grid, { sm: 3 })).toThrow('sm:grid-cols-3');
    expect(() => expectResponsiveGridClasses(grid, { base: 2 })).toThrow('one-column');
  });

  it.each([
    ['grid-cols-1', '"grid"'],
    ['grid sm:grid-cols-2', '"grid-cols-1"'],
    ['grid grid-cols-3', 'grid-cols-3'],
    ['grid grid-cols-1 max-md:grid-cols-2', 'max-md:grid-cols-2'],
    ['grid grid-cols-1 w-[320px]', 'w-[320px]'],
  ])('rejects an invalid grid (%s)', (classes, reason) => {
    expect(() => expectResponsiveGridClasses(classes)).toThrow(reason);
  });

  it('requires full width and optionally full max width', () => {
    expectResponsiveWidthClasses('w-full max-w-full');
    expectWidthClasses('w-full', { requireMaxWidthFull: false });
  });

  it.each([
    ['max-w-full', '"w-full"'],
    ['w-full', '"max-w-full"'],
    ['w-full max-w-full w-[320px]', 'w-[320px]'],
    ['w-full max-w-full max-sm:hidden', 'max-sm:hidden'],
  ])('rejects invalid responsive widths (%s)', (classes, reason) => {
    expect(() => expectResponsiveWidthClasses(classes)).toThrow(reason);
  });

  it('requires the 44px minimum touch target token', () => {
    expectTouchTarget('min-h-11 inline-flex');
    expect(() => expectTouchTarget('min-h-10')).toThrow('min-h-11');
    expect(() => expectTouchTarget('sm:min-h-11')).toThrow('min-h-11');
  });

  it('checks full-width mobile buttons that return to auto width at sm', () => {
    expectButtonFullWidthOnMobile(button);
    expectFullWidthOnMobileButton(button);
  });

  it.each([
    ['sm:w-auto', '"w-full"'],
    ['w-full md:w-auto', '"sm:w-auto"'],
    [`${button} w-[200px]`, 'w-[200px]'],
    [`${button} max-sm:w-auto`, 'max-sm:w-auto'],
    [`${button} grid-cols-2`, 'grid-cols-2'],
  ])('rejects invalid mobile button widths (%s)', (classes, reason) => {
    expect(() => expectButtonFullWidthOnMobile(classes)).toThrow(reason);
  });
});

describe('accessible roles and labels', () => {
  it.each([
    ['<button role=" status "></button>', 'status'],
    ['<button></button>', 'button'],
    ['<a href="#settings">Settings</a>', 'link'],
    ['<a>Settings</a>', null],
    ['<input type="checkbox">', 'checkbox'],
    ['<input type="radio">', 'radio'],
    ['<input type="submit">', 'button'],
    ['<input>', 'textbox'],
    ['<img alt="Chart">', 'img'],
    ['<h2>Settings</h2>', 'heading'],
    ['<section></section>', 'region'],
    ['<nav></nav>', 'navigation'],
    ['<div></div>', null],
  ])('maps %s to role %s', (markup, role) => {
    document.body.innerHTML = markup;
    const element = document.body.children[0];
    expect(getAccessibleRole(element)).toBe(role);
    if (role !== null) expectAccessibleRole(element, role);
  });

  it('returns null for an img without alt', () => {
    const img = document.createElement('img');
    expect(getAccessibleRole(img)).toBeNull();
  });

  it('rejects a mismatched role', () => {
    expect(() => expectAccessibleRole(document.createElement('button'), 'link')).toThrow('link');
  });

  it('uses the first available name from label, label references, text, and title', () => {
    document.body.innerHTML = `
      <span id="first"> Add </span><span id="last"> filter </span>
      <button aria-label=" Create " aria-labelledby="first missing last" title="New">
        New  \n filter
      </button>`;
    const element = document.body.children[2];

    expect(getAccessibleName(element)).toBe('Create');
    element.setAttribute('aria-label', ' ');
    expect(getAccessibleName(element)).toBe('Add filter');
    element.setAttribute('aria-labelledby', 'missing');
    expect(getAccessibleName(element)).toBe('New filter');
    element.textContent = ' ';
    expect(getAccessibleName(element)).toBe('New');
    element.removeAttribute('title');
    expect(getAccessibleName(element)).toBe('');
  });

  it('requires a name and checks exact text when given', () => {
    const element = document.createElement('div');
    expect(() => expectAccessibleName(element)).toThrow('non-empty accessible name');
    element.textContent = 'Loading';
    expectAccessibleName(element);
    expectAccessibleName(element, 'Loading');
    expect(() => expectAccessibleName(element, 'Loaded')).toThrow('Loaded');
  });

  it('requires a direct aria-label for an icon-only button', () => {
    document.body.innerHTML = `
      <button aria-label=" Close " aria-labelledby="label"><svg></svg></button>
      <span id="label">Close</span>`;
    const element = document.body.children[0];
    expectIconOnlyControlLabel(element);
    expectIconOnlyControlLabel(element, 'Close');
    expect(() => expectIconOnlyControlLabel(element, 'Open')).toThrow('Open');
    element.setAttribute('aria-label', ' ');
    expect(() => expectIconOnlyControlLabel(element)).toThrow('non-empty aria-label');
    element.removeAttribute('aria-label');
    expect(() => expectIconOnlyControlLabel(element)).toThrow('non-empty aria-label');
  });
});

describe('keyboard and focus', () => {
  it.each(['<button></button>', '<div role="button" tabindex="0"></div>'])(
    'focuses an attached keyboard control (%s)',
    (markup) => {
      document.body.innerHTML = markup;
      const element = document.body.children[0];
      expectKeyboardOperable(element);
      expect(document.activeElement).toBe(element);
    }
  );

  it.each([
    ['<div></div>', 'keyboard-focusable'],
    ['<button tabindex="-1"></button>', 'keyboard-focusable'],
    ['<div tabindex=""></div>', 'keyboard-focusable'],
    ['<input type="hidden">', 'keyboard-focusable'],
    ['<button disabled></button>', 'enabled'],
    ['<button aria-disabled="true"></button>', 'enabled'],
    ['<button aria-hidden="true"></button>', 'not hidden'],
  ])('rejects an inoperable control (%s)', (markup, reason) => {
    document.body.innerHTML = markup;
    expect(() => expectKeyboardOperable(document.body.children[0])).toThrow(reason);
  });

  it('requires keyboard controls to be attached', () => {
    expect(() => expectKeyboardOperable(document.createElement('button'))).toThrow('document.body');
  });

  it.each([
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
    'focus-visible:outline-2 focus-visible:outline-primary',
    'focus:ring-2',
  ])('accepts a visible focus indicator (%s)', (classes) => {
    const element = document.createElement('button');
    element.className = classes;
    expectVisibleFocus(classes);
    expectVisibleFocus(element);
  });

  it.each([
    'outline-none',
    'focus-visible:outline-none',
    'focus-visible:ring-0 focus:ring-offset-2',
    'focus-visible:ring-offset-accent',
    'hover:ring-2',
  ])('rejects a missing focus indicator (%s)', (classes) => {
    expect(() => expectVisibleFocus(classes)).toThrow('visible focus indicator');
  });
});
