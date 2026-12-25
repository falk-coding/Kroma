import { allUnits, peers, sees, unitCells, type Puzzle, type Unit } from './rules.ts';

/** One human-readable deduction. The hint system shows exactly these. */
export type Step =
  | { kind: 'place'; technique: 'single'; tier: 1; cell: number; unit: Unit }
  | {
      kind: 'eliminate';
      /** confined/group: `units` together only fit inside `within`. block: a stone on `cells` would starve `units[0]`. */
      technique: 'confined' | 'block' | 'group';
      tier: 2 | 3 | 4;
      cells: number[];
      units: Unit[];
      within: Unit[];
      /** Candidate cells that prove the deduction. */
      evidence: number[];
    };

type Board = Pick<Puzzle, 'size' | 'regions'>;

/** Candidate grid for one puzzle, reused by rating and hints. */
export class Logic {
  readonly p: Board;
  readonly cand: Uint8Array;
  readonly stones = new Set<number>();
  private readonly units: Unit[];
  private readonly cells: Map<Unit, number[]>;

  constructor(p: Board, stones: Iterable<number> = [], crosses: Iterable<number> = []) {
    this.p = p;
    this.cand = new Uint8Array(p.regions.length).fill(1);
    this.units = allUnits(p.size);
    this.cells = new Map(this.units.map((u) => [u, unitCells(p, u)]));
    for (const c of crosses) this.cand[c] = 0;
    for (const s of stones) this.place(s);
  }

  place(cell: number): void {
    this.stones.add(cell);
    this.cand[cell] = 0;
    for (const i of peers(this.p, cell)) this.cand[i] = 0;
  }

  apply(step: Step): void {
    if (step.kind === 'place') this.place(step.cell);
    else for (const c of step.cells) this.cand[c] = 0;
  }

  get solved(): boolean {
    return this.stones.size === this.p.size;
  }

  /** The easiest deduction available right now, or null when pure logic is stuck. */
  next(): Step | null {
    if (this.solved) return null;
    const open = this.units
      .filter((u) => !this.cells.get(u)!.some((c) => this.stones.has(c)))
      .map((u) => ({ u, left: this.cells.get(u)!.filter((c) => this.cand[c]) }));
    if (open.some((o) => o.left.length === 0)) return null; // contradiction
    for (const { u, left } of open)
      if (left.length === 1) return { kind: 'place', technique: 'single', tier: 1, cell: left[0], unit: u };
    return (
      this.group(open, 1) ??
      this.block(open, 2, 3) ??
      this.group(open, 2) ??
      this.block(open, 4, 99) ??
      this.largeGroups(open)
    );
  }

  private largeGroups(open: { u: Unit; left: number[] }[]): Step | null {
    for (let k = 3; k <= this.p.size - 2; k++) {
      const s = this.group(open, k);
      if (s) return s;
    }
    return null;
  }

  /** Cells that see every remaining option of some unit can never hold a stone. */
  private block(open: { u: Unit; left: number[] }[], min: number, max: number): Step | null {
    const byLength = open.filter((o) => o.left.length >= min && o.left.length <= max).sort((a, b) => a.left.length - b.left.length);
    for (const { u, left } of byLength) {
      const cells: number[] = [];
      for (let i = 0; i < this.cand.length; i++)
        if (this.cand[i] && !left.includes(i) && left.every((c) => sees(this.p, i, c))) cells.push(i);
      if (cells.length)
        return { kind: 'eliminate', technique: 'block', tier: max <= 3 ? 2 : 3, cells, units: [u], within: [], evidence: left };
    }
    return null;
  }

  /**
   * k regions that only fit in k lines use those lines up (and the reverse: k lines that only offer k regions
   * use those regions up).
   */
  private group(open: { u: Unit; left: number[] }[], k: number): Step | null {
    const n = this.p.size;
    const regions = open.filter((o) => o.u.type === 'region');
    if (k >= regions.length) return null;
    for (const type of ['row', 'col'] as const) {
      const lineOf = (c: number) => (type === 'row' ? (c / n) | 0 : c % n);
      const regionOf = (c: number) => this.p.regions[c];
      const lines = open.filter((o) => o.u.type === type);
      const s =
        this.findGroup(regions, k, lineOf, type) ?? this.findGroup(lines, k, regionOf, 'region');
      if (s) return s;
    }
    return null;
  }

  private findGroup(
    items: { u: Unit; left: number[] }[],
    k: number,
    hold: (cell: number) => number,
    withinType: Unit['type'],
  ): Step | null {
    const masks = items.map((o) => o.left.reduce((m, c) => m | (1 << hold(c)), 0));
    const pick: number[] = [];
    const search = (from: number, mask: number): Step | null => {
      if (pick.length === k) {
        const evidence = pick.flatMap((i) => items[i].left);
        const own = new Set(evidence);
        const cells: number[] = [];
        for (let c = 0; c < this.cand.length; c++) if (this.cand[c] && mask & (1 << hold(c)) && !own.has(c)) cells.push(c);
        if (!cells.length) return null;
        const within: Unit[] = [];
        for (let i = 0; i < this.p.size; i++) if (mask & (1 << i)) within.push({ type: withinType, index: i });
        return {
          kind: 'eliminate',
          technique: k === 1 ? 'confined' : 'group',
          tier: k === 1 ? 2 : k === 2 ? 3 : 4,
          cells,
          units: pick.map((i) => items[i].u),
          within,
          evidence,
        };
      }
      for (let i = from; i < items.length; i++) {
        const m = mask | masks[i];
        if (bits(m) > k) continue;
        pick.push(i);
        const s = search(i + 1, m);
        pick.pop();
        if (s) return s;
      }
      return null;
    };
    return search(0, 0);
  }
}

function bits(m: number): number {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
}

export interface Rating {
  solvable: boolean;
  /** Hardest technique needed, 1–4. */
  tier: number;
  /** Weighted amount of work. */
  score: number;
  solution: number[];
}

const WEIGHT = [0, 1, 3, 8, 14];

/** Solves with human techniques only. `solvable: false` means a player would have to guess. */
export function rate(p: Board): Rating {
  const l = new Logic(p);
  let tier = 1;
  let score = 0;
  for (let s = l.next(); s; s = l.next()) {
    l.apply(s);
    tier = Math.max(tier, s.tier);
    score += WEIGHT[s.tier];
  }
  const solution = [...l.stones].sort((a, b) => a - b).map((c) => c % p.size);
  return { solvable: l.solved, tier, score, solution };
}

/** Lowest score for difficulty 2, 3 … 10. */
const STEPS = [8, 13, 18, 24, 31, 39, 48, 60, 80];

/** 1–10, from how many and how hard deductions the board takes. */
export function difficulty(p: Board): number {
  const { score } = rate(p);
  return 1 + STEPS.filter((s) => score >= s).length;
}
