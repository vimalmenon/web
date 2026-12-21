import { expect, it } from 'vitest';
import * as ui from './index';

const EXPECTED_COMPONENTS = [
  'StoryRow',
  'PONav',
  'Card',
  'Badge',
  'Button',
  'PageHeader',
  'EmptyNote',
  'ErrorNote',
  'Skeleton',
  'DateInput',
] as const;

it('exports all ten shared components from the ui barrel', () => {
  expect(EXPECTED_COMPONENTS).toHaveLength(10);

  for (const name of EXPECTED_COMPONENTS) {
    const component = ui[name];
    expect(component, name).toBeDefined();
    expect(component, name).not.toBeNull();
    expect(['function', 'object'], name).toContain(typeof component);
  }
});

it('keeps the barrel free of undefined component exports', () => {
  for (const name of EXPECTED_COMPONENTS) {
    expect(ui[name], name).toBeTruthy();
    expect(ui[name], name).not.toBeNull();
  }
});
