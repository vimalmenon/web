import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import SystemArchitecturePage from './SystemArchitecturePage';

afterEach(cleanup);

describe('SystemArchitecturePage', () => {
  it('renders the page header and architecture diagram', () => {
    render(
      <MemoryRouter>
        <SystemArchitecturePage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'System Architecture' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Architecture diagram' })).toBeTruthy();
  });
});
