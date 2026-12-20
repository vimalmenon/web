import { describe, expect, it } from 'vitest';
import { unwrapList } from './api';

interface StoryItem {
  id: string;
  title: string;
}

describe('unwrapList', () => {
  it('returns the items array from a typed {items: T[]} wrapper without copying', () => {
    const items: StoryItem[] = [
      { id: 'COM-1', title: 'First' },
      { id: 'COM-2', title: 'Second' },
    ];

    const result = unwrapList<StoryItem>({ items });

    expect(result).toBe(items);
    expect(result).toEqual(items);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('COM-1');
  });

  it('returns an empty array for an empty items wrapper', () => {
    const result = unwrapList<string>({ items: [] });

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('infers the item type from an inline wrapper', () => {
    const result = unwrapList({ items: [{ id: 'uv-1', active: true }] });

    expect(result).toEqual([{ id: 'uv-1', active: true }]);
    expect(result[0].active).toBe(true);
  });
});
