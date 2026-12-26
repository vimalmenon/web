import { describe, expect, it } from 'vitest';
import * as direct from '../components/ui/index';
import * as barrel from './uiBarrel';

describe('compliance UI barrel', () => {
  it.each([
    'Badge',
    'Button',
    'Card',
    'EmptyNote',
    'ErrorNote',
    'PageHeader',
    'PONav',
    'ScopeField',
    'Skeleton',
  ] as const)('re-exports the shared %s component', (name) => {
    expect(barrel[name]).toBeDefined();
    expect(barrel[name]).toBe(direct[name]);
  });
});
