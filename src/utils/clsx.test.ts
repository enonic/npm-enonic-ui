import { cx } from 'class-variance-authority';
import { describe, expect, it } from 'vite-plus/test';

import { type ClassValue, clsx } from './clsx';

// cva 0.7.1 re-exports the clsx package as `cx`.
describe('clsx matches the clsx package', () => {
  const values: ClassValue[] = [
    'a',
    ' b  c ',
    '',
    0,
    1,
    -1.5,
    Number.NaN,
    0n,
    2n,
    true,
    false,
    null,
    undefined,
    [],
    ['a', ['b', [null, 'c']], { d: true, e: 0 }],
    [0, 1, 2n, '', true],
    {},
    { a: true, b: false, c: 1, d: null, 'e f': 'yes' },
  ];

  it('for every single value', () => {
    for (const value of values) expect(clsx(value)).toBe(cx(value));
  });

  it('for every pair of values, spread or nested', () => {
    for (const first of values) {
      for (const second of values) {
        expect(clsx(first, second)).toBe(cx(first, second));
        expect(clsx([first, [second]])).toBe(cx([first, [second]]));
      }
    }
  });

  it('without arguments', () => {
    expect(clsx()).toBe(cx());
  });
});
