import { generate } from './generator.ts';
import { JOURNEY } from './journey-data.ts';
import type { Puzzle } from './rules.ts';
import { findSolutions } from './solver.ts';

export const LEVELS_PER_CHAPTER = 20;
export const BAKED_LEVELS = JOURNEY.length;

export function decode(level: string): Puzzle {
  const size = Math.sqrt(level.length);
  const regions = [...level].map((ch) => ch.charCodeAt(0) - 97);
  return { size, regions, solution: findSolutions(size, regions, 1)[0] };
}

/** Levels are 1-based. Past the baked ones the journey goes on forever from seeds. */
export function journeyPuzzle(level: number): Puzzle {
  if (level <= BAKED_LEVELS) return decode(JOURNEY[level - 1]);
  const beat = (level - 1) % 5;
  const size = [8, 9, 9, 7, 9][beat];
  return generate({ size, seed: `journey:${level}`, minTier: beat === 3 ? 2 : 3, maxTier: beat === 4 ? 4 : 3 });
}
