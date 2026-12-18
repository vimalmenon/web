import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { assertFullWidth, assertNoFixedWidths, assertResponsiveGrid } from './responsiveClasses';

afterEach(cleanup);

describe('assertResponsiveGrid', () => {
  const responsiveGrid = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';

  it('accepts a mobile-first grid', () => {
    render(createElement('div', { className: responsiveGrid, 'data-testid': 'grid' }));
    expect(() => assertResponsiveGrid(screen.getByTestId('grid'))).not.toThrow();
  });

  it('rejects a grid missing a breakpoint class', () => {
    render(
      createElement('div', { className: 'grid grid-cols-1 sm:grid-cols-2', 'data-testid': 'grid' })
    );
    expect(() => assertResponsiveGrid(screen.getByTestId('grid'))).toThrow(/lg:grid-cols-3/);
  });

  it('rejects an unprefixed multi-column grid class', () => {
    const className = responsiveGrid + ' grid-cols-' + '4';
    render(createElement('div', { className, 'data-testid': 'grid' }));
    expect(() => assertResponsiveGrid(screen.getByTestId('grid'))).toThrow(
      /unprefixed multi-column/
    );
  });
});

describe('assertFullWidth', () => {
  it.each(['w-full', 'max-w-full'])('accepts %s', (className) => {
    render(createElement('div', { className, 'data-testid': 'container' }));
    expect(() => assertFullWidth(screen.getByTestId('container'))).not.toThrow();
  });

  it('rejects a container with neither full-width class', () => {
    render(createElement('div', { className: 'w-1/2', 'data-testid': 'container' }));
    expect(() => assertFullWidth(screen.getByTestId('container'))).toThrow(/w-full.*max-w-full/);
  });
});

describe('assertNoFixedWidths', () => {
  it('accepts a fluid container and descendant', () => {
    render(
      createElement(
        'div',
        { className: 'w-full max-w-full', 'data-testid': 'container' },
        createElement('p', { className: 'min-w-0' }, 'ok')
      )
    );
    expect(() => assertNoFixedWidths(screen.getByTestId('container'))).not.toThrow();
  });

  it('rejects a fixed pixel width on the container', () => {
    const fixedClass = ['w', '-[', 720, 'px]'].join('');
    render(createElement('div', { className: fixedClass, 'data-testid': 'container' }));
    expect(() => assertNoFixedWidths(screen.getByTestId('container'))).toThrow(/DIV.*w-\[720px\]/);
  });

  it('rejects a fixed minimum pixel width on a descendant', () => {
    const fixedClass = ['min-w', '-[', 320, 'px]'].join('');
    render(
      createElement(
        'div',
        { 'data-testid': 'container' },
        createElement('p', { className: fixedClass }, 'fixed')
      )
    );
    expect(() => assertNoFixedWidths(screen.getByTestId('container'))).toThrow(
      /P.*min-w-\[320px\]/
    );
  });
});
