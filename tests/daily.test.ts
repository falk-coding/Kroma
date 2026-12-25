import { describe, expect, it } from 'vitest';
import { addDays, dailyNumber, dailyPuzzle, dailySize, dateKey, extendStreak, liveStreak, weekday } from '../src/game/daily.ts';
import { hash } from '../src/game/rng.ts';
import { rate } from '../src/game/logic.ts';
import { hasUniqueSolution } from '../src/game/solver.ts';

describe('daily challenge', () => {
  it('gives everyone the same puzzle on the same date', () => {
    expect(dailyPuzzle('2026-12-25')).toEqual(dailyPuzzle('2026-12-25'));
    // Pinned: if this changes, players on different app versions get different dailies.
    expect(hash(dailyPuzzle('2026-12-25').regions.join(''))).toMatchInlineSnapshot(`1046053533`);
  });
  it('gives a new, sound puzzle every day', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const key = addDays('2027-01-01', i);
      const p = dailyPuzzle(key);
      seen.add(p.regions.join(''));
      expect(p.size).toBe(dailySize(key));
      expect(hasUniqueSolution(p.size, p.regions)).toBe(true);
      expect(rate(p).solvable).toBe(true);
    }
    expect(seen.size).toBe(60);
  });
  it('handles dates across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(weekday('2026-12-25')).toBe(4);
    expect(dailyNumber('2026-01-01')).toBe(1);
    expect(dateKey(new Date(2027, 2, 5, 23, 59))).toBe('2027-03-05');
  });
  it('counts streaks', () => {
    let s = { current: 0, best: 0, last: null as string | null };
    s = extendStreak(s, '2026-12-30');
    s = extendStreak(s, '2026-12-31');
    s = extendStreak(s, '2027-01-01');
    expect(extendStreak(s, '2027-01-01')).toEqual({ current: 3, best: 3, last: '2027-01-01' });
    expect(liveStreak(s, '2027-01-02')).toBe(3);
    expect(liveStreak(s, '2027-01-03')).toBe(0);
    expect(extendStreak(s, '2027-01-05')).toEqual({ current: 1, best: 3, last: '2027-01-05' });
  });
});
