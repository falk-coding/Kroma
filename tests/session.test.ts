import { describe, expect, it } from 'vitest';
import { generate } from '../src/game/generator.ts';
import { applyHint, getHint } from '../src/game/hints.ts';
import { Logic } from '../src/game/logic.ts';
import { newProgress, recordWin, START_HINTS } from '../src/game/progress.ts';
import { peers, solutionCells } from '../src/game/rules.ts';
import { Session } from '../src/game/session.ts';

const puzzle = generate({ size: 7, seed: 'session', minTier: 2 });
const answer = solutionCells(puzzle);
const play = () => new Session(puzzle, { lives: 3, autoCross: true });
const zen = () => new Session(puzzle, { lives: null, autoCross: true });
/** A cell that breaks no rule against `stones` but isn't part of the solution. */
const sneakyWrong = (s: Session) => puzzle.regions.findIndex((_, c) => !s.isSolution(c) && !s.seenByStone(c) && !s.locked.has(c));

describe('session with lives', () => {
  it('is won by placing the solution', () => {
    const s = play();
    answer.forEach((c, i) => expect(s.place(c)).toMatchObject({ type: 'placed', solved: i === answer.length - 1 }));
    expect(s.solved).toBe(true);
    expect(s.stars).toBe(3);
  });
  it('bounces visible conflicts for free', () => {
    const s = play();
    s.place(answer[0]);
    const clash = peers(puzzle, answer[0])[0];
    expect(s.place(clash)).toEqual({ type: 'bounced', cell: clash, against: [answer[0]] });
    expect(s.lives).toBe(3);
  });
  it('takes a life for a logical mistake, locks the cell and fails at zero', () => {
    const s = play();
    for (const left of [2, 1, 0]) {
      const c = sneakyWrong(s);
      expect(s.place(c)).toMatchObject({ type: 'wrong', livesLeft: left });
      expect(s.shown(c)).toBe('locked');
      expect(s.cross([c], false)).toEqual([]);
    }
    expect(s.failed).toBe(true);
    expect(s.place(answer[0]).type).toBe('ignored');
    s.revive();
    expect(s.lives).toBe(1);
    expect(s.place(answer[0]).type).toBe('placed');
    expect(s.stars).toBe(1);
  });
  it('never costs a life while forgiving', () => {
    const s = new Session(puzzle, { lives: 3, autoCross: true, forgiving: true });
    expect(s.place(sneakyWrong(s))).toMatchObject({ type: 'wrong', costsLife: false });
    expect(s.lives).toBe(3);
  });
});

describe('session without lives', () => {
  it('keeps clashing stones and reports the pair', () => {
    const s = zen();
    s.place(answer[0]);
    const clash = peers(puzzle, answer[0])[0];
    const r = s.place(clash);
    expect(r).toMatchObject({ type: 'placed' });
    expect(s.conflicts()).toHaveLength(1);
    expect(s.place(clash)).toEqual({ type: 'removed', cell: clash });
    expect(s.conflicts()).toHaveLength(0);
  });
});

describe('marks', () => {
  it('auto-crosses follow the stone when it is undone', () => {
    const s = play();
    const p = peers(puzzle, answer[2])[0];
    s.place(answer[2]);
    expect(s.shown(p)).toBe('auto');
    s.undo();
    expect(s.shown(p)).toBe('empty');
    s.autoCross = false;
    s.place(answer[2]);
    expect(s.shown(p)).toBe('empty');
  });
  it('undoes a drag stroke in one step and restores a cleared board', () => {
    const s = zen();
    s.beginGroup();
    [0, 1, 2].forEach((c) => s.cross([c], true));
    s.endGroup();
    expect(s.marks.slice(0, 3)).toEqual([1, 1, 1]);
    s.clear();
    expect(s.untouched).toBe(true);
    s.undo();
    expect(s.marks.slice(0, 3)).toEqual([1, 1, 1]);
    s.undo();
    expect(s.untouched).toBe(true);
    expect(s.undo()).toBe(false);
  });
  it('survives save and load', () => {
    const s = play();
    s.place(answer[0]);
    s.place(sneakyWrong(s));
    s.ms = 1234.5;
    const copy = new Session(puzzle, { lives: 3, autoCross: true }, JSON.parse(JSON.stringify(s.save())));
    expect(copy.save()).toEqual(s.save());
    expect(copy.lives).toBe(2);
  });
});

describe('hints', () => {
  it('can carry any board from empty to solved, and are always true', () => {
    for (let i = 0; i < 40; i++) {
      const p = generate({ size: 5 + (i % 5), seed: `hint${i}`, minTier: 1 + (i % 4) });
      const s = new Session(p, { lives: 3, autoCross: i % 2 === 0 });
      for (let guard = 0; !s.solved; guard++) {
        expect(guard).toBeLessThan(200);
        const h = getHint(s)!;
        if (h.kind === 'place') expect(s.isSolution(h.cell)).toBe(true);
        if (h.kind === 'eliminate') expect(h.cells.some((c) => s.isSolution(c))).toBe(false);
        applyHint(s, h);
      }
      expect(s.mistakes).toBe(0);
    }
  });
  it('explains why: a single names a unit with exactly one option left', () => {
    const p = generate({ size: 6, seed: 'why', maxTier: 1 });
    const l = new Logic(p);
    const step = l.next()!;
    expect(step.kind).toBe('place');
    if (step.kind === 'place' && step.unit.type === 'region')
      expect(p.regions.filter((g) => g === step.unit.index)).toHaveLength(1);
  });
  it('points out wrong marks before anything else', () => {
    const s = zen();
    s.cross([answer[3]], true);
    expect(getHint(s)).toEqual({ kind: 'wrong-cross', cell: answer[3] });
    const bad = sneakyWrong(s);
    s.place(bad);
    expect(getHint(s)).toEqual({ kind: 'wrong-stone', cell: bad });
    applyHint(s, getHint(s)!);
    applyHint(s, getHint(s)!);
    expect(s.untouched).toBe(true);
  });
});

describe('progress', () => {
  it('keeps the best stars and hands out a free hint only the first time', () => {
    const p = newProgress();
    p.stars = [3, 3, 3, 3];
    const win = { mode: 'journey', size: 5, ms: 9000, stars: 2, level: 5 } as const;
    expect(recordWin(p, win).freeHint).toBe(true);
    expect(recordWin(p, { ...win, stars: 1, ms: 5000 })).toMatchObject({ freeHint: false, record: true });
    expect(p.stars[4]).toBe(2);
    expect(p.hintTokens).toBe(START_HINTS + 1);
    expect(p.stats.best[5]).toBe(5000);
  });
  it('archive wins do not touch the streak', () => {
    const p = newProgress();
    const win = { mode: 'daily', size: 7, ms: 1, stars: 3, date: '2026-12-20' } as const;
    expect(recordWin(p, win, '2026-12-25').streak).toBeNull();
    expect(recordWin(p, { ...win, date: '2026-12-25' }, '2026-12-25').streak).toBe(1);
  });
});
