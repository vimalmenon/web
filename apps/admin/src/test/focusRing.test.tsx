import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Card, Input, Select, Textarea } from '../components/ui';
import { focusRing } from '../lib/focusRing';

afterEach(cleanup);

const tokens = focusRing.split(' ');

function expectFocusTokens(element: Element) {
  for (const token of tokens) {
    expect(element.classList.contains(token), `Expected ${token}`).toBe(true);
  }
}

describe('standardized focus ring (COM-55)', () => {
  it('applies the focusRing token to buttons, links, inputs and interactive cards', async () => {
    render(
      <MemoryRouter>
        <div>
          <a href="/wiki" className={focusRing}>
            Docs link
          </a>
          <Button>Save</Button>
          <Input aria-label="Name" value="" onChange={vi.fn()} />
          <Select
            aria-label="Status"
            value="open"
            options={[{ value: 'open', label: 'Open' }]}
            onChange={vi.fn()}
          />
          <Textarea aria-label="Notes" value="" onChange={vi.fn()} />
          <Card as="div" tabIndex={0} role="button" aria-label="Interactive card">
            Card content
          </Card>
        </div>
      </MemoryRouter>
    );

    expectFocusTokens(screen.getByRole('link', { name: 'Docs link' }));
    expectFocusTokens(screen.getByRole('button', { name: 'Save' }));
    expectFocusTokens(screen.getByLabelText('Name'));
    expectFocusTokens(screen.getByRole('combobox', { name: 'Status' }));
    expectFocusTokens(screen.getByLabelText('Notes'));
    expectFocusTokens(screen.getByRole('button', { name: 'Interactive card' }));
  });

  it('keeps interactive elements reachable and focusable with the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <div>
          <Button>First</Button>
          <a href="/wiki" className={focusRing}>
            Second
          </a>
          <Input aria-label="Third" value="" onChange={vi.fn()} />
          <Card as="div" tabIndex={0} role="button" aria-label="Fourth">
            Fourth card
          </Card>
        </div>
      </MemoryRouter>
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Second' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('Third'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fourth' }));
  });

  it('supports the Button anchor variant with the same focusRing classes', () => {
    render(
      <MemoryRouter>
        <Button href="/stories/create">Create story</Button>
      </MemoryRouter>
    );
    expectFocusTokens(screen.getByRole('link', { name: 'Create story' }));
  });
});
