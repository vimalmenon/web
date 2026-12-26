// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { readFileSync } from 'node:fs';
// @ts-expect-error Use Node's file URLs rather than jsdom's URL implementation.
import { URL as NodeURL } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AccessDeniedPage from './AccessDeniedPage';
import { Button } from './ui';
import SignInPage from './SignInPage';

const auth = vi.hoisted(() => ({
  signOut: vi.fn(),
  signInWithGoogle: vi.fn(),
  retry: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authState,
}));

const authState: {
  status: 'ready' | 'loading' | 'unconfigured' | 'error';
  error: string | null;
  signOut: typeof auth.signOut;
  signInWithGoogle: typeof auth.signInWithGoogle;
  retry: typeof auth.retry;
} = {
  status: 'ready',
  error: null,
  signOut: auth.signOut,
  signInWithGoogle: auth.signInWithGoogle,
  retry: auth.retry,
};

beforeEach(() => {
  authState.status = 'ready';
  authState.error = null;
  auth.signOut.mockClear();
  auth.signInWithGoogle.mockClear();
  auth.retry.mockClear();
});

afterEach(cleanup);

describe('COM-19 raw button migration guard', () => {
  const components = [
    'AppShell.tsx',
    'ConversationDisplay.tsx',
    'AccessDeniedPage.tsx',
    'AgentTreeNode.tsx',
    'SignInPage.tsx',
    'ChatMessageInput.tsx',
  ];

  it.each(components)('%s uses the Button primitive without raw <button>', (file) => {
    const source = readFileSync(new NodeURL(`./${file}`, import.meta.url), 'utf8');
    expect(source).not.toMatch(/<button\b/);
    expect(source).not.toMatch(/<\/button>/);
    expect(source).toMatch(/import\s*\{[^}]*\bButton\b[^}]*\}\s*from\s*'\.\/ui'/);
  });
});

describe('Button primitive variants and forwarded props', () => {
  it('applies primary, outline, ghost and unstyled variant classes', () => {
    render(
      <>
        <Button variant="primary">Primary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="unstyled">Unstyled</Button>
      </>
    );
    expect(screen.getByRole('button', { name: 'Primary' }).className).toContain('bg-primary');
    expect(screen.getByRole('button', { name: 'Outline' }).className).toContain('border-border');
    expect(screen.getByRole('button', { name: 'Ghost' }).className).toContain(
      'hover:bg-surface-muted'
    );
    expect(screen.getByRole('button', { name: 'Unstyled' }).className).not.toContain('bg-primary');
  });

  it('forwards role, aria-haspopup, aria-expanded and boolean attributes', () => {
    render(
      <Button role="menuitem" aria-haspopup="menu" aria-expanded={true}>
        Menu action
      </Button>
    );
    const button = screen.getByRole('menuitem', { name: 'Menu action' });
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('AccessDeniedPage uses Button primitive', () => {
  it('renders a primary Sign out button that calls signOut', () => {
    render(<AccessDeniedPage />);
    const button = screen.getByRole('button', { name: 'Sign out' });
    expect(button.className).toContain('bg-primary');
    fireEvent.click(button);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });
});

describe('SignInPage uses Button primitive', () => {
  it('renders the Google sign-in button and disables it when unconfigured', () => {
    authState.status = 'unconfigured';
    render(<SignInPage />);
    const button = screen.getByRole('button', { name: /Continue with Google/i });
    expect(button.className).toContain('bg-primary');
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('calls signInWithGoogle and shows the ghost retry button on error state', () => {
    authState.status = 'error';
    authState.error = 'Sign in failed';
    render(<SignInPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
    expect(auth.signInWithGoogle).toHaveBeenCalledTimes(1);

    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(retry.className).toContain('hover:bg-surface-muted');
    fireEvent.click(retry);
    expect(auth.retry).toHaveBeenCalledTimes(1);
  });
});
