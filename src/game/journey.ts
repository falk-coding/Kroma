import { BEYOND } from './beyond-data.ts';
import { generate } from './generator.ts';
import { JOURNEY } from './journey-data.ts';
import type { Puzzle } from './rules.ts';
import { findSolutions } from './solver.ts';

export const LEVELS_PER_CHAPTER = 20;
export const BAKED_LEVELS = JOURNEY.length + BEYOND.length;
/** Ways to turn and mirror a board, besides leaving it as it is. */
const TURNS = 7;

export function decode(level: string): Puzzle {
  const size = Math.sqrt(level.length);
  const regions = [...level].map((ch) => ch.charCodeAt(0) - 97);
  return { size, regions, solution: findSolutions(size, regions, 1)[0] };
}

/** turn 1–7: bit 1 and 2 mirror the board, bit 4 swaps rows and columns. */
export function turned(level: string, turn: number): string {
  const n = Math.sqrt(level.length);
  return Array.from({ length: n * n }, (_, i) => {
    let r = (i / n) | 0, c = i % n;
    if (turn & 4) [r, c] = [c, r];
    if (turn & 1) r = n - 1 - r;
    if (turn & 2) c = n - 1 - c;
    return level[r * n + c];
  }).join('');
}

/**
 * Levels are 1-based and never end. 1–500 are baked. Boards this tough take too long to find on a phone, so the next
 * 2100 are the hard ones turned and mirrored, which plays like new. After that every level is generated from its seed.
 */
export function journeyPuzzle(level: number): Puzzle {
  if (level <= JOURNEY.length) return decode(JOURNEY[level - 1]);
  if (level <= BAKED_LEVELS) return decode(BEYOND[level - JOURNEY.length - 1]);
  const past = level - BAKED_LEVELS - 1;
  const turn = 1 + Math.floor(past / BEYOND.length);
  if (turn <= TURNS) return decode(turned(BEYOND[past % BEYOND.length], turn));
  return generate({ size: level % 10 === 0 ? 10 : 9, seed: `journey:${level}`, minTier: 3, maxTier: 4 });
}
