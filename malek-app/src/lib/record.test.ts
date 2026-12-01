import { describe, expect, it } from 'vitest';
import { asRecord } from './record';

describe('asRecord', () => {
  it('keeps plain objects as they are', () => {
    const value = { a: 1 };
    expect(asRecord(value)).toBe(value);
  });
  it('turns null, undefined, arrays and primitives into an empty record', () => {
    for (const value of [null, undefined, [], [1], 'x', 5, true]) expect(asRecord(value)).toEqual({});
  });
});
