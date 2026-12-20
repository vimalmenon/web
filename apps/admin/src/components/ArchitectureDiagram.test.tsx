import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { architectureGraph } from '../lib/architectureData';
import ArchitectureDiagramDefault, {
  ArchitectureDiagram,
  type ArchitectureDiagramProps,
} from './ArchitectureDiagram';

afterEach(cleanup);

function renderDiagram(props?: ArchitectureDiagramProps) {
  render(
    <MemoryRouter>
      <ArchitectureDiagram {...props} />
    </MemoryRouter>
  );
}

function pointer(
  target: HTMLElement,
  type: string,
  {
    pointerId = 1,
    pointerType = 'mouse',
    ...position
  }: MouseEventInit & {
    pointerId?: number;
    pointerType?: string;
  } = {}
) {
  // jsdom does not provide PointerEvent; keep its mouse coordinates and pointer identity.
  fireEvent(
    target,
    Object.assign(new MouseEvent(type, { bubbles: true, ...position }), { pointerId, pointerType })
  );
}

describe('ArchitectureDiagram', () => {
  it('renders semantic layers, all 22 clickable nodes and connections', () => {
    renderDiagram();

    expect(screen.getByRole('heading', { level: 2, name: 'Architecture diagram' })).toBeTruthy();
    expect(
      screen.getByRole('navigation', { name: 'Architecture diagram zoom controls' })
    ).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(22);

    const layers = [
      [
        'Microservices',
        [
          'Clio',
          'Atlas',
          'Athena',
          'Orpheus',
          'Iris',
          'Angelos',
          'Helios',
          'Hestia',
          'Mnemosyne',
          'Pythia',
          'Sophia',
          'Horae',
          'Agora',
          'Argus',
          'Kokoro',
        ],
      ],
      ['Infrastructure', ['Traefik', 'ArgoCD', 'Authelia', 'Cloudflare Tunnel']],
      ['External integrations', ['S3', 'DynamoDB', 'SMTP']],
    ] as const;
    const nodesByLabel = new Map(architectureGraph.nodes.map((node) => [node.label, node]));

    for (const [layer, labels] of layers) {
      expect(screen.getByRole('heading', { level: 3, name: layer })).toBeTruthy();
      const list = within(screen.getByRole('list', { name: `${layer} nodes` }));
      expect(list.getAllByRole('listitem')).toHaveLength(labels.length);

      for (const label of labels) {
        const node = nodesByLabel.get(label);
        const link = list.getByRole('link', {
          name: `${label} — ${layer} layer — open documentation`,
        });
        expect(link.getAttribute('href')).toBe(node?.href);
        expect(link.textContent).toContain(node?.description);
        expect(within(link).getByText(layer)).toBeTruthy();
        expect(link.classList.contains('min-h-11')).toBe(true);
      }
    }

    expect(screen.getByRole('heading', { level: 3, name: 'Connections' })).toBeTruthy();
    const connections = within(screen.getByRole('list', { name: 'Architecture connections' }));
    expect(connections.getAllByRole('listitem')).toHaveLength(25);
    const connection = connections.getByText('(calls API)').closest('li');
    expect(connection?.textContent).toBe('Helios→connects toHestia(calls API)');
  });

  it('uses the graph prop instead of defaults', () => {
    renderDiagram({
      graph: {
        nodes: [
          {
            id: 'clio',
            label: 'Custom Clio',
            layer: 'microservices',
            description: 'Custom node',
            href: '/wiki',
          },
        ],
        edges: [{ from: 'clio', to: 's3', label: 'custom connection' }],
      },
    });

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /^Custom Clio — / }).textContent).toContain(
      'Custom node'
    );
    expect(screen.getByText('1 node')).toBeTruthy();
    const connections = within(screen.getByRole('list', { name: 'Architecture connections' }));
    expect(connections.getAllByRole('listitem')).toHaveLength(1);
    expect(connections.getByText('Custom Clio')).toBeTruthy();
    expect(connections.getByText('s3')).toBeTruthy();
  });

  it('zooms within bounds and resets both zoom and an active pan', () => {
    renderDiagram();

    const stage = screen.getByTestId('architecture-diagram-stage');
    const viewport = screen.getByTestId('architecture-diagram-viewport');
    const level = screen.getByLabelText('Zoom level');
    const zoomIn = screen.getByRole<HTMLButtonElement>('button', { name: 'Zoom in' });
    const zoomOut = screen.getByRole<HTMLButtonElement>('button', { name: 'Zoom out' });
    const reset = screen.getByRole('button', { name: 'Reset view' });
    for (const button of [zoomIn, zoomOut, reset]) {
      expect(button.classList.contains('min-h-11!')).toBe(true);
    }

    expect(level.textContent).toBe('100%');
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(1)');

    for (const percent of [125, 150, 175, 200, 200]) {
      fireEvent.click(zoomIn);
      expect(level.textContent).toBe(`${percent}%`);
    }
    expect(zoomIn.disabled).toBe(true);
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(2)');
    for (const percent of [175, 150, 125, 100, 75, 50, 50]) {
      fireEvent.click(zoomOut);
      expect(level.textContent).toBe(`${percent}%`);
    }
    expect(zoomOut.disabled).toBe(true);

    pointer(viewport, 'pointerdown');
    pointer(viewport, 'pointermove', { clientX: 20, clientY: 10 });
    expect(stage.style.transform).toBe('translate(20px, 10px) scale(0.5)');
    fireEvent.click(reset);
    pointer(viewport, 'pointermove', { clientX: 40 });
    expect(level.textContent).toBe('100%');
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(1)');
    expect(viewport.classList.contains('cursor-grab')).toBe(true);
  });

  it('pans via pointer events and stops on pointer up, cancel or leave', () => {
    renderDiagram();

    const stage = screen.getByTestId('architecture-diagram-stage');
    const viewport = screen.getByTestId('architecture-diagram-viewport');

    pointer(viewport, 'pointerdown', { clientX: 100, clientY: 100 });
    expect(viewport.classList.contains('cursor-grabbing')).toBe(true);
    pointer(viewport, 'pointermove', { clientX: 160, clientY: 130 });
    expect(stage.style.transform).toBe('translate(60px, 30px) scale(1)');
    pointer(viewport, 'pointerup');
    pointer(viewport, 'pointermove', { clientX: 500, clientY: 500 });
    expect(stage.style.transform).toBe('translate(60px, 30px) scale(1)');

    pointer(viewport, 'pointerdown', { pointerId: 2, pointerType: 'touch' });
    pointer(viewport, 'pointermove', {
      pointerId: 2,
      pointerType: 'touch',
      clientX: 10,
      clientY: -10,
    });
    pointer(viewport, 'pointercancel', { pointerId: 2, pointerType: 'touch' });
    pointer(viewport, 'pointermove', {
      pointerId: 2,
      pointerType: 'touch',
      clientX: 50,
      clientY: 50,
    });
    expect(stage.style.transform).toBe('translate(70px, 20px) scale(1)');

    pointer(viewport, 'pointerdown', { pointerId: 3 });
    pointer(viewport, 'pointerout', { pointerId: 3 });
    pointer(viewport, 'pointermove', { pointerId: 3, clientX: 40, clientY: 40 });
    expect(stage.style.transform).toBe('translate(70px, 20px) scale(1)');
    expect(viewport.classList.contains('cursor-grab')).toBe(true);
  });

  it('ignores non-primary mouse buttons, other pointers and drags started on links', () => {
    renderDiagram();

    const stage = screen.getByTestId('architecture-diagram-stage');
    const viewport = screen.getByTestId('architecture-diagram-viewport');
    const link = screen.getByRole('link', { name: /^Clio — / });
    pointer(viewport, 'pointerdown', { button: 2 });
    pointer(viewport, 'pointermove', { clientX: 30 });
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(1)');

    pointer(link, 'pointerdown');
    pointer(viewport, 'pointermove', { clientX: 30 });
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(1)');

    pointer(viewport, 'pointerdown');
    pointer(viewport, 'pointerdown', { pointerId: 99 });
    pointer(viewport, 'pointermove', { pointerId: 99, clientX: 50 });
    expect(stage.style.transform).toBe('translate(0px, 0px) scale(1)');
    pointer(viewport, 'pointerup', { pointerId: 99 });
    pointer(viewport, 'pointermove', { clientX: 10 });
    expect(stage.style.transform).toBe('translate(10px, 0px) scale(1)');
  });

  it('exports the same component by name and by default', () => {
    expect(ArchitectureDiagramDefault).toBe(ArchitectureDiagram);
  });
});
