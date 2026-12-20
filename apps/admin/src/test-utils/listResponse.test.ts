import { describe, expect, it } from 'vitest';
import { unwrapListPayload, unwrapListResponsePayload } from './listResponse';

describe('unwrapListPayload', () => {
  it.each(['items', 'videos', 'articles'])('unwraps the %s array', (key) => {
    const list = [{ id: 1 }];
    expect(unwrapListPayload<{ id: number }>({ [key]: list })).toBe(list);
  });

  it.each([
    { label: 'null', payload: null },
    { label: 'undefined', payload: undefined },
    { label: 'an empty object', payload: {} },
    { label: 'a non-array value', payload: { items: 'not a list' } },
  ])('returns an empty array for $label', ({ payload }) => {
    expect(unwrapListPayload(payload)).toEqual([]);
  });

  it('prefers items over videos and articles even when items is empty', () => {
    const items: string[] = [];
    expect(unwrapListPayload({ items, videos: ['video'], articles: ['article'] })).toBe(items);
  });

  it('skips a non-array value and prefers videos over articles', () => {
    const videos = ['video'];
    expect(unwrapListPayload({ items: {}, videos, articles: ['article'] })).toBe(videos);
  });

  it('returns a bare array unchanged through either export', () => {
    const list = [1, 2];
    expect(unwrapListPayload(list)).toBe(list);
    expect(unwrapListResponsePayload(list)).toBe(list);
  });
});
