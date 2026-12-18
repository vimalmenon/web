import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from './index';

afterEach(cleanup);

describe('Button', () => {
  it('keeps its minimum height and switches from full width to auto at sm', () => {
    render(<Button>Save</Button>);

    const { className } = screen.getByRole('button', { name: 'Save' });
    expect(className.includes('min-h-11')).toBe(true);
    expect(className.includes('sm:min-h-0')).toBe(false);
    expect(className.includes('w-full')).toBe(true);
    expect(className.includes('sm:w-auto')).toBe(true);
  });

  it('preserves the small size and primary variant classes', () => {
    render(
      <Button size="sm" variant="primary">
        Save
      </Button>
    );

    const { className } = screen.getByRole('button', { name: 'Save' });
    expect(className.includes('px-2.5')).toBe(true);
    expect(className.includes(' bg-primary ')).toBe(true);
  });

  it('forwards the accessible name of an icon-only button', () => {
    render(
      <Button aria-label="Add item">
        <span aria-hidden="true">+</span>
      </Button>
    );

    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy();
  });

  it('forwards the submit type to the native button', () => {
    render(<Button type="submit">Save</Button>);

    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.getAttribute('type')).toBe('submit');
  });

  it('forwards a custom className to the native button', () => {
    render(<Button className="my-custom-class">Save</Button>);

    const { className } = screen.getByRole('button', { name: 'Save' });
    expect(className.includes('my-custom-class')).toBe(true);
  });
});
