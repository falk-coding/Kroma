import { rate, type Rating } from './logic.ts';
import { Rng } from './rng.ts';
import { neighbours, type Puzzle } from './rules.ts';
import { findSolutions } from './solver.ts';

export interface Target {
  size: number;
  seed: number | string;
  minTier?: number;
  maxTier?: number;
}

export interface Generated extends Puzzle {
  rating: Rating;
}

const MAX_ATTEMPTS = 400;

/**
 * Deterministic: the same target always gives the same puzzle. Every result has exactly one solution and can be
 * solved without guessing. If the wanted tier is never hit, the closest valid puzzle is returned.
 */
export function generate({ size, seed, minTier = 1, maxTier = 4 }: Target): Generated {
  if (size < 4 || size > 10) throw new RangeError(`Unsupported size ${size}`);
  const rng = new Rng(seed);
  let best: Generated | null = null;
  let bestMiss = Infinity;
  for (let i = 0; i < MAX_ATTEMPTS || !best; i++) {
    const p = attempt(size, rng);
    if (!p) continue;
    const rating = rate(p);
    if (!rating.solvable) continue;
    const miss = Math.max(minTier - rating.tier, rating.tier - maxTier, 0);
    if (miss < bestMiss) {
      best = { ...p, rating };
      bestMiss = miss;
      if (!miss) break;
    }
  }
  return best!;
}

function attempt(size: number, rng: Rng): Puzzle | null {
  const solution = randomSolution(size, rng);
  const regions = growRegions(size, solution, rng);
  return makeUnique(size, regions, solution, rng) ? { size, regions, solution } : null;
}

export function randomSolution(size: number, rng: Rng): number[] {
  const cols: number[] = [];
  const walk = (): boolean => {
    if (cols.length === size) return true;
    for (const c of rng.shuffle(Array.from({ length: size }, (_, i) => i))) {
      if (cols.includes(c) || (cols.length && Math.abs(cols[cols.length - 1] - c) <= 1)) continue;
      cols.push(c);
      if (walk()) return true;
      cols.pop();
    }
    return false;
  };
  walk();
  return cols;
}

/** Grow one connected region out of every stone. Uneven weights give a mix of small and sprawling fields. */
function growRegions(size: number, solution: number[], rng: Rng): number[] {
  const regions = new Array<number>(size * size).fill(-1);
  solution.forEach((c, r) => (regions[r * size + c] = r));
  const weights = solution.map(() => 1 + rng.int(12));
  let left = size * size - size;
  while (left > 0) {
    const options: [cell: number, region: number][] = [];
    for (let i = 0; i < regions.length; i++) {
      if (regions[i] >= 0) continue;
      for (const nb of neighbours(size, i)) if (regions[nb] >= 0) options.push([i, regions[nb]]);
    }
    const total = options.reduce((s, [, g]) => s + weights[g], 0);
    let roll = rng.int(total);
    for (const [cell, g] of options) {
      roll -= weights[g];
      if (roll < 0) {
        regions[cell] = g;
        break;
      }
    }
    left--;
  }
  return regions;
}

/** Break every alternative solution by handing one of its cells to a neighbouring region. Mutates `regions`. */
function makeUnique(size: number, regions: number[], solution: number[], rng: Rng): boolean {
  for (let round = 0; round < 60; round++) {
    const alt = findSolutions(size, regions, 2).find((s) => s.some((c, r) => c !== solution[r]));
    if (!alt) return true;
    const cells = rng.shuffle(alt.flatMap((c, r) => (c !== solution[r] ? [r * size + c] : [])));
    if (!cells.some((cell) => reassign(size, regions, cell, rng))) return false;
  }
  return false;
}

function reassign(size: number, regions: number[], cell: number, rng: Rng): boolean {
  const from = regions[cell];
  const options = [...new Set(neighbours(size, cell).map((i) => regions[i]))].filter((g) => g !== from);
  if (!options.length) return false;
  regions[cell] = -1;
  if (!isConnected(size, regions, from)) {
    regions[cell] = from;
    return false;
  }
  regions[cell] = rng.pick(options);
  return true;
}

export function isConnected(size: number, regions: readonly number[], region: number): boolean {
  const start = regions.indexOf(region);
  if (start < 0) return false;
  const seen = new Set([start]);
  const queue = [start];
  for (const cell of queue)
    for (const nb of neighbours(size, cell))
      if (regions[nb] === region && !seen.has(nb)) {
        seen.add(nb);
        queue.push(nb);
      }
  return seen.size === regions.filter((g) => g === region).length;
}
