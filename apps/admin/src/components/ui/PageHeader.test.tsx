import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './index';

describe('PageHeader responsive classes', () => {
  it('wraps long titles and renders its description', () => {
    const { container } = render(
      <PageHeader title="A long heading" description="Some description" />
    );

    const heading = screen.getByRole('heading', { name: 'A long heading' });

    expect(heading.tagName).toBe('H1');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(heading.className).toContain('break-words');
    expect(heading.parentElement?.className).toContain('min-w-0');
    expect(screen.getByText('Some description')).toBeTruthy();
  });
});
