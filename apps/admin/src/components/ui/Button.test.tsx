import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, type ButtonProps } from './index';

afterEach(cleanup);

describe('Button', () => {
  it('renders a native button element by default and responds to user clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('href')).toBeNull();

    const user = userEvent.setup();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders an anchor element with the same styling when href is passed', async () => {
    const onClick = vi.fn();
    render(
      <Button href="/stories/backlog" variant="primary" onClick={onClick}>
        Backlog
      </Button>
    );

    const link = screen.getByRole('link', { name: 'Backlog' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/stories/backlog');
    expect(link.classList.contains('min-h-11')).toBe(true);
    expect(link.classList.contains('w-full')).toBe(true);
    expect(link.classList.contains('sm:w-auto')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Backlog' })).toBeNull();

    // jsdom does not support page navigation.
    link.addEventListener('click', (event) => event.preventDefault(), { once: true });
    const user = userEvent.setup();
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('exposes an accessible name via aria-label for icon-only usage and forwards aria-label to the anchor too', () => {
    render(
      <>
        <Button iconOnly aria-label="Add item">
          <span aria-hidden="true">+</span>
        </Button>
        <Button href="/new" iconOnly aria-label="Create story">
          <span aria-hidden="true">+</span>
        </Button>
      </>
    );

    const button = screen.getByRole('button', { name: 'Add item' });
    expect(button.getAttribute('aria-label')).toBe('Add item');

    const link = screen.getByRole('link', { name: 'Create story' });
    expect(link.getAttribute('aria-label')).toBe('Create story');
    expect(link.getAttribute('href')).toBe('/new');
  });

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

  it('gives icon-only buttons a centered 44px target and a visible focus ring', () => {
    render(
      <Button iconOnly aria-label="Add item">
        <span aria-hidden="true">+</span>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Add item' });
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'justify-center',
        'min-h-11',
        'min-w-11',
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-primary',
        'focus-visible:ring-offset-2',
      ])
    );
    expect(button.getAttribute('aria-label')).toBe('Add item');
  });

  it('renders icon-only focus-visible ring classes and provided aria-label', () => {
    render(
      <Button iconOnly aria-label="Close navigation">
        <span aria-hidden="true">×</span>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Close navigation' });
    expect(button.classList.contains('min-h-11')).toBe(true);
    expect(button.classList.contains('min-w-11')).toBe(true);
    expect(button.classList.contains('focus-visible:ring-2')).toBe(true);
    expect(button.classList.contains('focus-visible:ring-offset-2')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Close navigation');
  });

  it('requires aria-label on icon-only Button at the type level', () => {
    // @ts-expect-error icon-only Button requires aria-label
    const missingLabel: ButtonProps = {
      iconOnly: true,
      children: <span aria-hidden="true">+</span>,
    };
    expect(missingLabel.iconOnly).toBe(true);

    // @ts-expect-error icon-only Button requires aria-label even when href is provided
    const missingLinkLabel: ButtonProps = {
      iconOnly: true,
      href: '/x',
      children: missingLabel.children,
    };
    expect(missingLinkLabel.iconOnly).toBe(true);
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
