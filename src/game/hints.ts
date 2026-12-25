import { Logic, type Step } from './logic.ts';
import { CROSS, type Session } from './session.ts';

export type Hint =
  | { kind: 'wrong-stone'; cell: number }
  | { kind: 'wrong-cross'; cell: number }
  | Step;

/**
 * The easiest true thing the player can work out from the current board. Mistakes are pointed out first, since every
 * deduction after them would be built on sand.
 */
export function getHint(s: Session): Hint | null {
  if (s.solved) return null;
  const wrongStone = s.stones.find((c) => !s.isSolution(c));
  if (wrongStone !== undefined) return { kind: 'wrong-stone', cell: wrongStone };
  const wrongCross = s.marks.findIndex((m, c) => m === CROSS && s.isSolution(c));
  if (wrongCross >= 0) return { kind: 'wrong-cross', cell: wrongCross };
  const crosses = s.marks.flatMap((m, c) => (m === CROSS || s.locked.has(c) ? [c] : []));
  return new Logic(s.puzzle, s.stones, crosses).next();
}

/** Carry out what a hint says. */
export function applyHint(s: Session, h: Hint): void {
  if (h.kind === 'place') s.place(h.cell);
  else if (h.kind === 'eliminate') s.cross(h.cells, true);
  else if (h.kind === 'wrong-cross') s.cross([h.cell], false);
  else s.place(h.cell); // lifts the wrong stone (only possible without lives)
}
