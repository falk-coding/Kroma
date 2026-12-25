import { describe, expect, it } from 'vitest';
import { generate } from '../src/game/generator.ts';
import { traceRegion } from '../src/render/outline.ts';

/** Signed area: clockwise (y down) loops are positive, holes negative. */
const area = (l: [number, number][]) =>
  l.reduce((s, [x, y], i) => s + x * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * y, 0) / 2;

describe('region outlines', () => {
  it('enclose exactly the cells of the region', () => {
    for (let s = 0; s < 40; s++) {
      const p = generate({ size: 5 + (s % 5), seed: `o${s}` });
      for (let r = 0; r < p.size; r++) {
        const sum = traceRegion(p.size, p.regions, r).reduce((a, l) => a + area(l), 0);
        expect(sum).toBe(p.regions.filter((x) => x === r).length);
      }
    }
  });
  it('handles holes and corner-only contacts', () => {
    expect(traceRegion(3, [0, 0, 0, 0, 1, 0, 0, 0, 0], 0)).toHaveLength(2);
    expect(traceRegion(2, [0, 1, 1, 0], 0)).toHaveLength(2);
  });
});
