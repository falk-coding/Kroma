import { dateKey, extendStreak, type Streak } from './daily.ts';
import type { SavedSession } from './session.ts';

export type Mode = 'journey' | 'daily' | 'zen';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Progress {
  /** Best stars per finished level, index 0 = level 1. */
  stars: number[];
  daily: { done: Record<string, { ms: number; stars: number }>; unlocked: string[]; streak: Streak };
  stats: { solved: Record<Mode, number>; best: Record<number, number>; ms: number; perfect: number };
  hintTokens: number;
  sessions: Record<string, SavedSession>;
  zen: { size: number; difficulty: Difficulty; seed: number };
  seenThemes: string[];
}

export const START_HINTS = 5;
export const LEVELS_PER_FREE_HINT = 5;

export function newProgress(): Progress {
  return {
    stars: [],
    daily: { done: {}, unlocked: [], streak: { current: 0, best: 0, last: null } },
    stats: { solved: { journey: 0, daily: 0, zen: 0 }, best: {}, ms: 0, perfect: 0 },
    hintTokens: START_HINTS,
    sessions: {},
    zen: { size: 6, difficulty: 'easy', seed: 1 },
    seenThemes: [],
  };
}

export interface Win {
  mode: Mode;
  size: number;
  ms: number;
  stars: number;
  level?: number;
  date?: string;
}

export interface WinOutcome {
  record: boolean;
  freeHint: boolean;
  streak: number | null;
}

export function recordWin(p: Progress, w: Win, today = dateKey()): WinOutcome {
  const out: WinOutcome = { record: false, freeHint: false, streak: null };
  p.stats.solved[w.mode]++;
  if (w.mode !== 'zen') {
    p.stats.ms += w.ms;
    if (w.stars === 3) p.stats.perfect++;
    const best = p.stats.best[w.size];
    if (best === undefined || w.ms < best) {
      out.record = best !== undefined;
      p.stats.best[w.size] = w.ms;
    }
  }
  if (w.mode === 'journey' && w.level) {
    const first = p.stars[w.level - 1] === undefined;
    p.stars[w.level - 1] = Math.max(p.stars[w.level - 1] ?? 0, w.stars);
    if (first && w.level % LEVELS_PER_FREE_HINT === 0) {
      p.hintTokens++;
      out.freeHint = true;
    }
  }
  if (w.mode === 'daily' && w.date) {
    p.daily.done[w.date] ??= { ms: w.ms, stars: w.stars };
    if (w.date === today) {
      p.daily.streak = extendStreak(p.daily.streak, today);
      out.streak = p.daily.streak.current;
    }
  }
  return out;
}

export function nextLevel(p: Progress): number {
  return p.stars.length + 1;
}
