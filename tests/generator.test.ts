import { describe, expect, it } from 'vitest';
import { generate, isConnected } from '../src/game/generator.ts';
import { JOURNEY } from '../src/game/journey-data.ts';
import { decode, journeyPuzzle } from '../src/game/journey.ts';
import { rate } from '../src/game/logic.ts';
import { conflictPairs, isSolved, sees, solutionCells, type Puzzle } from '../src/game/rules.ts';
import { findSolutions, hasUniqueSolution } from '../src/game/solver.ts';

/** Deliberately naive reference solver, sharing no code with the real one. */
function bruteForce({ size: n, regions }: Pick<Puzzle, 'size' | 'regions'>): number[][] {
  const out: number[][] = [];
  const permute = (cols: number[], rest: number[]) => {
    if (!rest.length) {
      const fields = new Set(cols.map((c, r) => regions[r * n + c]));
      const touching = cols.some((c, r) => r > 0 && Math.abs(c - cols[r - 1]) === 1);
      if (fields.size === n && !touching) out.push(cols);
      return;
    }
    rest.forEach((c, i) => permute([...cols, c], rest.filter((_, j) => j !== i)));
  };
  permute([], Array.from({ length: n }, (_, i) => i));
  return out;
}

function expectSound(p: Puzzle) {
  expect(hasUniqueSolution(p.size, p.regions)).toBe(true);
  expect(isSolved(p, solutionCells(p))).toBe(true);
  expect(new Set(p.regions).size).toBe(p.size);
  for (let g = 0; g < p.size; g++) expect(isConnected(p.size, p.regions, g)).toBe(true);
  const r = rate(p);
  expect(r.solvable).toBe(true);
  expect(r.solution).toEqual(p.solution);
}

describe('solver', () => {
  it('finds both 4x4 placements when regions do not constrain anything', () => {
    // Columns as regions: only the no-touch rule is left, which allows exactly two boards.
    const regions = Array.from({ length: 16 }, (_, i) => i % 4);
    expect(findSolutions(4, regions, 10)).toEqual([[1, 3, 0, 2], [2, 0, 3, 1]]);
    expect(hasUniqueSolution(4, regions)).toBe(false);
  });
  it('reports zero solutions for an impossible board', () => {
    expect(findSolutions(4, new Array(16).fill(0))).toEqual([]);
  });
  it('agrees with brute force on generated and on random broken boards', () => {
    for (let size = 4; size <= 7; size++)
      for (let s = 0; s < 8; s++) {
        const p = generate({ size, seed: `bf${s}` });
        expect(bruteForce(p)).toEqual([p.solution]);
        const regions = p.regions.map((g, i) => (i % 5 === s % 5 ? (g + 1) % size : g));
        expect(findSolutions(size, regions, 1e6)).toEqual(bruteForce({ size, regions }));
      }
  });
});

describe('generator', () => {
  it.each([4, 5, 6, 7, 8, 9])('makes unique, connected, guess-free %ix%i boards', (size) => {
    for (let s = 0; s < 30; s++) expectSound(generate({ size, seed: `t${s}` }));
  });
  it('is deterministic per seed', () => {
    const a = generate({ size: 8, seed: 'same', minTier: 3 });
    expect(generate({ size: 8, seed: 'same', minTier: 3 })).toEqual(a);
    expect(generate({ size: 8, seed: 'other', minTier: 3 }).regions).not.toEqual(a.regions);
  });
  it('hits the requested difficulty', () => {
    for (let s = 0; s < 10; s++) {
      expect(generate({ size: 8, seed: s, minTier: 1, maxTier: 1 }).rating.tier).toBe(1);
      expect(generate({ size: 8, seed: s, minTier: 3, maxTier: 3 }).rating.tier).toBe(3);
    }
  });
  it('rejects unsupported sizes', () => {
    expect(() => generate({ size: 3, seed: 1 })).toThrow(RangeError);
  });
});

describe('journey', () => {
  it('has 200 distinct, unique, guess-free levels', () => {
    expect(new Set(JOURNEY).size).toBe(200);
    for (const l of JOURNEY) expectSound(decode(l));
  });
  it('starts with two 4x4 tutorials, the first opening with a one-cell field', () => {
    expect([1, 2].map((l) => journeyPuzzle(l).size)).toEqual([4, 4]);
    const { regions } = journeyPuzzle(1);
    expect([0, 1, 2, 3].some((g) => regions.filter((x) => x === g).length === 1)).toBe(true);
  });
  it('gets harder chapter by chapter', () => {
    const avg = (ch: number) =>
      JOURNEY.slice(ch * 20, ch * 20 + 20).reduce((s, l) => s + rate(decode(l)).score, 0) / 20;
    expect(avg(3)).toBeGreaterThan(avg(0));
    expect(avg(5)).toBeGreaterThan(avg(1));
    expect(avg(9)).toBeGreaterThan(avg(5));
    expect(avg(9)).toBeGreaterThan(avg(8));
  });
  it('continues forever past the baked levels', () => {
    for (let l = 201; l <= 210; l++) expectSound(journeyPuzzle(l));
    expect(journeyPuzzle(205)).toEqual(journeyPuzzle(205));
  });
});

describe('rules', () => {
  const p = { size: 4, regions: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3] };
  it('sees row, column, region and diagonal neighbours, nothing else', () => {
    expect(sees(p, 0, 3)).toBe(true); // row
    expect(sees(p, 0, 12)).toBe(true); // column
    expect(sees(p, 1, 4)).toBe(true); // region
    expect(sees(p, 5, 10)).toBe(true); // touching corners, different regions
    expect(sees(p, 0, 10)).toBe(false);
    expect(sees(p, 0, 0)).toBe(false);
  });
  it('lists conflicting pairs', () => {
    expect(conflictPairs(p, [0, 3, 10])).toEqual([[0, 3]]);
    expect(isSolved(p, [1, 7, 8])).toBe(false);
  });
});
