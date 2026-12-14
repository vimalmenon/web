import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import Agents from './Agents';

afterEach(cleanup);

describe('Agents', () => {
  it('renders the page heading and agent count', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'AI Team' })).toBeTruthy();
    expect(screen.getByText('10 agents')).toBeTruthy();
  });

  it('lists every agent by name', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    for (const name of [
      'Ask Sophia',
      'Product Owner',
      'Code Analyst',
      'Oracle',
      'UX Designer',
      'Q&A',
      'Wiki',
      'Blog Writer',
      'YouTube Script',
      'Marketing',
    ]) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });

  it('links to the org chart', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Org chart' })).toBeTruthy();
  });

  it("renders an 'Open tool' link for each agent", () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Open tool').length).toBe(10);
  });
});
