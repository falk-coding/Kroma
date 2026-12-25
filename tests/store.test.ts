import { afterEach, expect, test, vi } from 'vitest';
import { load, save } from '../src/storage/store.ts';

afterEach(() => vi.unstubAllGlobals());

test('progress saved under the old name follows along, and the new name wins once it exists', () => {
  const data = new Map([['kroma:progress', '{"stars":[3,2]}']]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
  expect(load('progress', { stars: [] as number[] })).toEqual({ stars: [3, 2] });
  save('progress', { stars: [3, 2, 1] });
  expect(data.get('piqi-niqi:progress')).toBe('{"stars":[3,2,1]}');
  expect(load('progress', { stars: [] as number[] })).toEqual({ stars: [3, 2, 1] });
});
