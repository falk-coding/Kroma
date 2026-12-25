import { generate, type Generated } from './generator.ts';

/** Calendar date on the player's own clock, YYYY-MM-DD. */
export function dateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const utc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export function addDays(key: string, days: number): string {
  return new Date(utc(key) + days * 86_400_000).toISOString().slice(0, 10);
}

/** 0 = Monday. */
export function weekday(key: string): number {
  return (new Date(utc(key)).getUTCDay() + 6) % 7;
}

/** Puzzle number shown when sharing. 1 January 2026 is number 1. */
export function dailyNumber(key: string): number {
  return Math.round((utc(key) - Date.UTC(2026, 0, 1)) / 86_400_000) + 1;
}

/** Gentle Monday, tough weekend. */
const WEEK: [size: number, minTier: number, maxTier: number][] = [
  [6, 1, 2],
  [7, 1, 2],
  [7, 2, 2],
  [8, 2, 2],
  [8, 2, 3],
  [8, 3, 3],
  [9, 3, 4],
];

export function dailySize(key: string): number {
  return WEEK[weekday(key)][0];
}

/** Same date, same puzzle, everywhere. Changing the generator or the seed prefix changes every daily. */
export function dailyPuzzle(key: string): Generated {
  const [size, minTier, maxTier] = WEEK[weekday(key)];
  return generate({ size, seed: `piqi-niqi:daily:${key}`, minTier, maxTier });
}

export interface Streak {
  current: number;
  best: number;
  last: string | null;
}

/** Only the puzzle of the current day counts, archive puzzles never do. */
export function extendStreak(s: Streak, today: string): Streak {
  if (s.last === today) return s;
  const current = s.last === addDays(today, -1) ? s.current + 1 : 1;
  return { current, best: Math.max(s.best, current), last: today };
}

/** The streak is still alive the day after the last solve. */
export function liveStreak(s: Streak, today: string): number {
  return s.last === today || s.last === addDays(today, -1) ? s.current : 0;
}
