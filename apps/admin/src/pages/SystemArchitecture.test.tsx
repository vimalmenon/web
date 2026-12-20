import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import SystemArchitecturePage from './SystemArchitecturePage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter>
      <SystemArchitecturePage />
    </MemoryRouter>
  );
}

describe('SystemArchitecture', () => {
  it('renders the page header title and description without errors', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'System Architecture' })).toBeTruthy();
    expect(
      screen.getByText(
        'Interactive architecture diagram of the Complete Automate stack — micro-army services, cluster infrastructure, and external integrations.'
      )
    ).toBeTruthy();
  });

  it('renders stack cards and badges with text labels', () => {
    renderPage();

    const microservices = screen.getByRole('list', { name: 'Microservices nodes' });
    const cards = within(microservices).getAllByRole('listitem');
    expect(cards.length).toBe(15);

    const firstCard = cards[0];
    expect(firstCard.className).toContain('rounded-card');
    expect(
      within(firstCard).getByRole('link', {
        name: 'Clio — Microservices layer — open documentation',
      })
    ).toBeTruthy();
    expect(within(firstCard).getByRole('heading', { level: 4, name: 'Clio' })).toBeTruthy();

    const layerBadges = within(microservices).getAllByText('Microservices');
    expect(layerBadges.length).toBeGreaterThanOrEqual(15);
    expect(layerBadges[0].tagName).toBe('SPAN');
    expect(layerBadges[0].className).toContain('rounded-full');
    expect(screen.getByText('15 nodes')).toBeTruthy();
    expect(screen.getByText('4 nodes')).toBeTruthy();
    expect(screen.getByText('3 nodes')).toBeTruthy();
  });

  it('renders the semantic legend for every architecture layer', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 3, name: 'Microservices' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Infrastructure' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'External integrations' })).toBeTruthy();

    const infrastructure = screen.getByRole('region', { name: 'Infrastructure' });
    const external = screen.getByRole('region', { name: 'External integrations' });
    expect(within(infrastructure).getByText('4 nodes')).toBeTruthy();
    expect(within(external).getByText('3 nodes')).toBeTruthy();
  });

  it('embeds the architecture diagram with an accessible name', () => {
    renderPage();

    const diagramRegion = screen.getByRole('region', { name: 'Architecture diagram' });
    expect(diagramRegion).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Architecture diagram' })).toBeTruthy();

    const viewport = screen.getByRole('group', { name: 'Pan and zoom architecture diagram' });
    expect(viewport.getAttribute('tabindex')).toBe('0');

    const zoomNav = screen.getByRole('navigation', {
      name: 'Architecture diagram zoom controls',
    });
    expect(within(zoomNav).getByRole('button', { name: 'Zoom in' })).toBeTruthy();
    expect(within(zoomNav).getByRole('button', { name: 'Zoom out' })).toBeTruthy();
  });
});
