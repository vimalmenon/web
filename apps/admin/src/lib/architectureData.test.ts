import { describe, expect, it } from 'vitest';

import {
  architectureGraph,
  getEdgesFor,
  getNode,
  getNodesByLayer,
  type ArchitectureLayer,
  type NodeId,
} from './architectureData';

const expectedIds: Record<ArchitectureLayer, NodeId[]> = {
  microservices: [
    'clio',
    'atlas',
    'athena',
    'orpheus',
    'iris',
    'angelos',
    'helios',
    'hestia',
    'mnemosyne',
    'pythia',
    'sophia',
    'horae',
    'agora',
    'argus',
    'kokoro',
  ],
  infrastructure: ['traefik', 'argocd', 'authelia', 'cloudflare-tunnel'],
  external: ['s3', 'dynamodb', 'smtp'],
};

describe('architectureGraph', () => {
  it('has 22 unique nodes', () => {
    const ids = architectureGraph.nodes.map((node) => node.id);
    expect(ids).toHaveLength(22);
    expect(new Set(ids).size).toBe(22);
  });

  it('only connects defined nodes', () => {
    const ids = new Set(architectureGraph.nodes.map((node) => node.id));
    for (const { from, to } of architectureGraph.edges) {
      expect(ids.has(from)).toBe(true);
      expect(ids.has(to)).toBe(true);
    }
  });

  it('gives every node display text and a relative admin route', () => {
    for (const { label, description, href } of architectureGraph.nodes) {
      expect(label.trim()).toBeTruthy();
      expect(description.trim()).toBeTruthy();
      expect(href).toMatch(/^\/(wiki|architecture)$/);
    }
  });
});

describe('getNode', () => {
  it('finds a known node and returns undefined for an unknown id', () => {
    expect(getNode('clio')).toEqual({
      id: 'clio',
      label: 'Clio',
      layer: 'microservices',
      description:
        'DynamoDB persistence / key-value store — single source of truth for business records',
      href: '/wiki',
    });
    expect(getNode('unknown')).toBeUndefined();
  });
});

describe('getEdgesFor', () => {
  it('returns all incoming and outgoing edges for Hestia', () => {
    expect(getEdgesFor('hestia')).toEqual([
      { from: 'helios', to: 'hestia', label: 'calls API' },
      { from: 'hestia', to: 'clio', label: 'persists data' },
      { from: 'traefik', to: 'hestia', label: 'routes to' },
      { from: 'argocd', to: 'hestia', label: 'deploys' },
      { from: 'hestia', to: 'mnemosyne', label: 'reads & writes stories' },
      { from: 'hestia', to: 'pythia', label: 'generates text' },
      { from: 'sophia', to: 'hestia', label: 'proxies to' },
    ]);
  });
});

describe('getNodesByLayer', () => {
  it.each(['microservices', 'infrastructure', 'external'] as const)(
    'returns exactly the nodes in the %s layer',
    (layer) => {
      const nodes = getNodesByLayer(layer);
      expect(nodes).toHaveLength(expectedIds[layer].length);
      expect(new Set(nodes.map((node) => node.id))).toEqual(new Set(expectedIds[layer]));
      expect(nodes.every((node) => node.layer === layer)).toBe(true);
    }
  );
});
