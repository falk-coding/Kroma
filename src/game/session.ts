import { conflictPairs, isSolved, sees, type Puzzle } from './rules.ts';

export type Mark = 0 | 1 | 2;
export const EMPTY = 0, CROSS = 1, STONE = 2;

export interface SessionOptions {
  /** null = no lives: wrong stones stay on the board. */
  lives: number | null;
  autoCross: boolean;
  /** Wrong stones bounce without costing a life (the two tutorial levels). */
  forgiving?: boolean;
}

export interface SavedSession {
  marks: string;
  locked: number[];
  lives: number | null;
  mistakes: number;
  hints: number;
  ms: number;
}

export type PlaceResult =
  | { type: 'placed'; cell: number; conflicts: [number, number][]; solved: boolean }
  | { type: 'removed'; cell: number }
  /** Breaks a rule against a visible stone: bounced, free of charge. */
  | { type: 'bounced'; cell: number; against: number[] }
  /** Breaks no visible rule but is logically wrong. */
  | { type: 'wrong'; cell: number; livesLeft: number; costsLife: boolean }
  | { type: 'ignored'; cell: number };

type Change = [cell: number, from: Mark];

/** All state of one puzzle in play. Knows nothing about pixels, sound or ads. */
export class Session {
  readonly puzzle: Puzzle;
  readonly marks: Mark[];
  /** Crosses left by costly mistakes. They are facts, so they can't be erased. */
  readonly locked = new Set<number>();
  readonly maxLives: number | null;
  readonly forgiving: boolean;
  lives: number | null;
  autoCross: boolean;
  mistakes = 0;
  hints = 0;
  ms = 0;
  private history: Change[][] = [];
  private group: Change[] | null = null;

  constructor(puzzle: Puzzle, o: SessionOptions, saved?: SavedSession | null) {
    this.puzzle = puzzle;
    this.lives = this.maxLives = o.lives;
    this.autoCross = o.autoCross;
    this.forgiving = !!o.forgiving;
    this.marks = new Array<Mark>(puzzle.regions.length).fill(EMPTY);
    if (saved && saved.marks.length === this.marks.length) {
      [...saved.marks].forEach((m, i) => (this.marks[i] = Number(m) as Mark));
      saved.locked.forEach((c) => this.locked.add(c));
      this.lives = o.lives === null ? null : saved.lives;
      this.mistakes = saved.mistakes;
      this.hints = saved.hints;
      this.ms = saved.ms;
    }
  }

  save(): SavedSession {
    return {
      marks: this.marks.join(''),
      locked: [...this.locked],
      lives: this.lives,
      mistakes: this.mistakes,
      hints: this.hints,
      ms: Math.round(this.ms),
    };
  }

  get stones(): number[] {
    return this.marks.flatMap((m, i) => (m === STONE ? [i] : []));
  }
  get solved(): boolean {
    return isSolved(this.puzzle, this.stones);
  }
  get failed(): boolean {
    return this.lives !== null && this.lives <= 0;
  }
  get canUndo(): boolean {
    return this.history.length > 0;
  }
  get untouched(): boolean {
    return this.marks.every((m) => m === EMPTY);
  }
  get stars(): number {
    return Math.max(1, 3 - this.mistakes - this.hints);
  }

  isSolution(cell: number): boolean {
    const n = this.puzzle.size;
    return this.puzzle.solution[(cell / n) | 0] === cell % n;
  }

  seenByStone(cell: number): boolean {
    return this.stones.some((s) => sees(this.puzzle, s, cell));
  }

  /** What the player sees in a cell, including automatic crosses. */
  shown(cell: number): 'empty' | 'cross' | 'auto' | 'locked' | 'stone' {
    if (this.marks[cell] === STONE) return 'stone';
    if (this.locked.has(cell)) return 'locked';
    if (this.marks[cell] === CROSS) return 'cross';
    return this.autoCross && this.seenByStone(cell) ? 'auto' : 'empty';
  }

  conflicts(): [number, number][] {
    return conflictPairs(this.puzzle, this.stones);
  }

  /** The "stone" action: place, or lift an existing stone where that's allowed. */
  place(cell: number): PlaceResult {
    if (this.failed || this.solved) return { type: 'ignored', cell };
    if (this.marks[cell] === STONE) {
      // With lives every stone on the board is right, so it is fired in place.
      if (this.maxLives !== null) return { type: 'ignored', cell };
      this.commit([[cell, EMPTY]]);
      return { type: 'removed', cell };
    }
    if (this.locked.has(cell)) return { type: 'ignored', cell };
    if (this.maxLives !== null) {
      const against = this.stones.filter((s) => sees(this.puzzle, s, cell));
      if (against.length) return { type: 'bounced', cell, against };
      if (!this.isSolution(cell)) {
        if (!this.forgiving) {
          this.mistakes++;
          this.lives!--;
          this.locked.add(cell);
          this.marks[cell] = EMPTY;
        }
        return { type: 'wrong', cell, livesLeft: this.lives!, costsLife: !this.forgiving };
      }
    }
    this.commit([[cell, STONE]]);
    return { type: 'placed', cell, conflicts: this.conflicts().filter((p) => p.includes(cell)), solved: this.solved };
  }

  /** Set or erase manual crosses. Returns the cells that changed. */
  cross(cells: number[], on: boolean): number[] {
    if (this.failed || this.solved) return [];
    const changed = cells.filter(
      (c) => this.marks[c] === (on ? EMPTY : CROSS) && !this.locked.has(c) && !(on && this.shown(c) === 'auto'),
    );
    if (changed.length) this.commit(changed.map((c) => [c, on ? CROSS : EMPTY]));
    return changed;
  }

  /** Everything between begin and end is undone in one go (drag strokes). */
  beginGroup(): void {
    this.group = [];
  }
  endGroup(): void {
    if (this.group?.length) this.history.push(this.group);
    this.group = null;
  }

  undo(): boolean {
    if (this.solved || this.failed) return false;
    const last = this.history.pop();
    if (!last) return false;
    for (const [cell, from] of last.reverse()) if (!this.locked.has(cell)) this.marks[cell] = from;
    return true;
  }

  /** Clear the board. Lives, time and locked facts stay. */
  clear(): boolean {
    if (this.solved || this.failed) return false;
    const changes = this.marks.flatMap((m, i): [number, Mark][] => (m === EMPTY ? [] : [[i, EMPTY]]));
    if (changes.length) this.commit(changes);
    return changes.length > 0;
  }

  restart(): void {
    this.marks.fill(EMPTY);
    this.locked.clear();
    this.history = [];
    this.lives = this.maxLives;
    this.mistakes = this.hints = this.ms = 0;
  }

  /** Continue after running out of lives. */
  revive(): void {
    if (this.failed) this.lives = 1;
  }

  private commit(changes: [cell: number, to: Mark][]): void {
    const undo: Change[] = changes.map(([cell]) => [cell, this.marks[cell]]);
    for (const [cell, to] of changes) this.marks[cell] = to;
    if (this.group) this.group.push(...undo);
    else this.history.push(undo);
  }
}
