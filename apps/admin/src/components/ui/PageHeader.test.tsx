import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as uiBarrel from './index';
import { PageHeader } from './index';
import { PageHeader as StubPageHeader } from './PageHeader';

afterEach(cleanup);

describe('PageHeader responsive classes', () => {
  it('wraps long titles and renders its description', () => {
    const { container } = render(
      <PageHeader title="A long heading" description="Some description" />
    );

    const heading = screen.getByRole('heading', { name: 'A long heading' });

    expect(heading.tagName).toBe('H1');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(heading.className).toContain('break-words');
    expect(heading.parentElement?.className).toContain('min-w-0');
    expect(screen.getByText('Some description')).toBeTruthy();
  });
});

describe('PageHeader semantic structure', () => {
  it('renders a semantic header element containing the h1 title with break-words', () => {
    const { container } = render(
      <PageHeader title="A long heading" description="Some description" />
    );

    const header = container.querySelector('header');
    const heading = screen.getByRole('heading', { level: 1, name: 'A long heading' });

    expect(header).toBeTruthy();
    expect(header?.tagName).toBe('HEADER');
    expect(header?.contains(heading)).toBe(true);
    expect(heading.tagName).toBe('H1');
    expect(heading.className).toContain('break-words');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll('header')).toHaveLength(1);
    expect(screen.getByText('Some description')).toBeTruthy();
  });

  it('omits the description paragraph when description is not provided', () => {
    const { container } = render(<PageHeader title="Heading only" />);

    expect(container.querySelector('header')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Heading only' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(container.querySelector('p')).toBeNull();
  });

  it('is exported from the ui barrel', () => {
    expect(uiBarrel.PageHeader).toBeDefined();
    expect(uiBarrel.PageHeader).toBe(PageHeader);
    expect(typeof uiBarrel.PageHeader).toBe('function');
  });

  it('re-exports the shared PageHeader from the stub module', () => {
    expect(StubPageHeader).toBe(PageHeader);
  });
});
