import { useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { architectureGraph, getNode } from '../lib/architectureData';
import type { ArchitectureGraph, ArchitectureLayer, NodeId } from '../lib/architectureData';
import { Badge, Button, Card } from './ui';

const LAYER_ORDER: ArchitectureLayer[] = ['microservices', 'infrastructure', 'external'];
const LAYER_LABELS: Record<ArchitectureLayer, string> = {
  microservices: 'Microservices',
  infrastructure: 'Infrastructure',
  external: 'External integrations',
};
const MIN_SCALE = 0.5;
const MAX_SCALE = 2;
const ZOOM_STEP = 0.25;

export interface ArchitectureDiagramProps {
  graph?: ArchitectureGraph;
  className?: string;
}

export function ArchitectureDiagram({
  graph = architectureGraph,
  className = '',
}: ArchitectureDiagramProps) {
  const id = useId();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const zoomIn = () => setScale((s) => Math.min(MAX_SCALE, s + ZOOM_STEP));
  const zoomOut = () => setScale((s) => Math.max(MIN_SCALE, s - ZOOM_STEP));

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // Capturing a pointer that starts on a link would redirect its click to the viewport.
    if (e.target instanceof Element && e.target.closest('a')) return;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX ?? 0,
      startY: e.clientY ?? 0,
      originX: offset.x,
      originY: offset.y,
    };
    setDragging(true);
    if (
      typeof e.currentTarget.setPointerCapture === 'function' &&
      typeof e.pointerId === 'number'
    ) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setOffset({
      x: drag.originX + e.clientX - drag.startX,
      y: drag.originY + e.clientY - drag.startY,
    });
  }

  function handlePointerEnd(e?: ReactPointerEvent<HTMLDivElement>) {
    if (
      !dragRef.current ||
      (e?.pointerId !== undefined && dragRef.current.pointerId !== e.pointerId)
    ) {
      return;
    }
    dragRef.current = null;
    setDragging(false);
  }

  function resetView() {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    handlePointerEnd();
  }

  function nodeLabel(nodeId: NodeId) {
    const node =
      graph === architectureGraph
        ? getNode(nodeId)
        : graph.nodes.find((node) => node.id === nodeId);
    return node?.label ?? nodeId;
  }

  return (
    <section className={`w-full max-w-full ${className}`} aria-labelledby={`${id}-heading`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="text-lg font-semibold tracking-tight text-foreground">
            Architecture diagram
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-foreground">
            Drag the diagram background to pan, or use the zoom controls. Each node opens its
            service documentation or page.
          </p>
        </div>
        <nav
          aria-label="Architecture diagram zoom controls"
          className="flex shrink-0 flex-wrap items-center gap-2"
        >
          <Button
            className="min-h-11!"
            onClick={zoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label="Zoom out"
          >
            Zoom out
          </Button>
          <output
            aria-label="Zoom level"
            aria-live="polite"
            className="min-w-14 text-center text-sm font-medium text-foreground"
          >
            {Math.round(scale * 100)}%
          </output>
          <Button
            className="min-h-11!"
            onClick={zoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label="Zoom in"
          >
            Zoom in
          </Button>
          <Button variant="ghost" className="min-h-11!" onClick={resetView} aria-label="Reset view">
            Reset view
          </Button>
        </nav>
      </div>
      <div
        data-testid="architecture-diagram-viewport"
        className={`relative mt-3 max-h-[75vh] w-full max-w-full touch-none overflow-auto rounded-card border border-border bg-surface-muted/40 p-3 sm:p-4 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        role="group"
        aria-label="Pan and zoom architecture diagram"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
      >
        <div
          data-testid="architecture-diagram-stage"
          className="w-full max-w-full origin-top-left transition-transform duration-75"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {LAYER_ORDER.map((layer) => {
              const layerNodes = graph.nodes.filter((node) => node.layer === layer);
              const headingId = `${id}-${layer}`;

              return (
                <section
                  key={layer}
                  aria-labelledby={headingId}
                  className="min-w-0 rounded-card border border-border bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id={headingId} className="text-base font-semibold text-foreground">
                      {LAYER_LABELS[layer]}
                    </h3>
                    <Badge tone="neutral">
                      {layerNodes.length} {layerNodes.length === 1 ? 'node' : 'nodes'}
                    </Badge>
                  </div>
                  <ul className="mt-3 space-y-2" aria-label={`${LAYER_LABELS[layer]} nodes`}>
                    {layerNodes.map((node) => (
                      <Card as="li" key={node.id} className="min-w-0 p-0!">
                        <Link
                          to={node.href}
                          className="block min-h-11 rounded-card p-3 text-foreground transition-colors hover:bg-surface-muted/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          aria-label={`${node.label} — ${LAYER_LABELS[layer]} layer — open documentation`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-semibold text-foreground">{node.label}</h4>
                            <Badge tone="neutral">{LAYER_LABELS[layer]}</Badge>
                          </div>
                          <p className="mt-1 break-words text-xs text-muted">{node.description}</p>
                          <span className="mt-2 inline-block text-xs font-medium text-primary">
                            Open documentation
                          </span>
                        </Link>
                      </Card>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <section
            aria-labelledby={`${id}-connections`}
            className="mt-4 min-w-0 rounded-card border border-border bg-surface p-3"
          >
            <h3 id={`${id}-connections`} className="text-base font-semibold text-foreground">
              Connections
            </h3>
            <ul
              className="mt-2 space-y-1 text-sm text-foreground"
              aria-label="Architecture connections"
            >
              {graph.edges.map((edge, index) => (
                <li
                  key={`${edge.from}-${edge.to}-${index}`}
                  className="flex flex-wrap items-center gap-1 break-words"
                >
                  <span className="font-medium">{nodeLabel(edge.from)}</span>
                  <span aria-hidden="true">→</span>
                  <span className="sr-only">connects to</span>
                  <span className="font-medium">{nodeLabel(edge.to)}</span>
                  <span className="text-muted">({edge.label})</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}

export default ArchitectureDiagram;
