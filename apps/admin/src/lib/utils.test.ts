import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('combines conditional, object, and array inputs and skips undefined', () => {
    const isHidden = false;

    expect(cn(['text-sm', isHidden && 'hidden'], { 'font-bold': true }, undefined)).toBe(
      'text-sm font-bold'
    );
  });

  it('keeps the last conflicting Tailwind class', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
  });

  it('keeps Tailwind classes that set different properties', () => {
    expect(cn('text-sm', 'text-primary')).toBe('text-sm text-primary');
  });
});
