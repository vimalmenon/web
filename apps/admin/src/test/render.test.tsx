import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { render, Button, Input } from './render';

afterEach(cleanup);

describe('render', () => {
  it('finds a button by role and accessible name', () => {
    const { getByRole } = render(<Button>Save</Button>);

    expect(getByRole('button', { name: 'Save' })).toBeTruthy();
  });

  it('finds an input by label', () => {
    const { getByLabelText } = render(<Input aria-label="Email" />);

    expect(getByLabelText('Email')).toBeTruthy();
  });

  it('finds a button asynchronously by role and accessible name', async () => {
    const { findByRole } = render(<Button>Save</Button>);

    expect(await findByRole('button', { name: 'Save' })).toBeTruthy();
  });

  it('re-exports Button and Input from the UI barrel', () => {
    expect(Button).toBeTruthy();
    expect(Input).toBeTruthy();
  });
});
