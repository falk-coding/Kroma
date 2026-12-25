export interface Puzzle {
  size: number;
  /** Region index (0..size-1) for every cell, row by row. */
  regions: number[];
  /** Column of the stone in every row. */
  solution: number[];
}

export type UnitType = 'row' | 'col' | 'region';
export interface Unit {
  type: UnitType;
  index: number;
}

export function unitCells(p: Pick<Puzzle, 'size' | 'regions'>, u: Unit): number[] {
  const { size: n, regions } = p;
  if (u.type === 'row') return Array.from({ length: n }, (_, c) => u.index * n + c);
  if (u.type === 'col') return Array.from({ length: n }, (_, r) => r * n + u.index);
  const out: number[] = [];
  regions.forEach((g, i) => g === u.index && out.push(i));
  return out;
}

export function allUnits(n: number): Unit[] {
  const out: Unit[] = [];
  for (const type of ['region', 'row', 'col'] as const) for (let index = 0; index < n; index++) out.push({ type, index });
  return out;
}

/** True when stones on a and b would break a rule. */
export function sees(p: Pick<Puzzle, 'size' | 'regions'>, a: number, b: number): boolean {
  if (a === b) return false;
  const n = p.size;
  const ar = (a / n) | 0, ac = a % n, br = (b / n) | 0, bc = b % n;
  return ar === br || ac === bc || p.regions[a] === p.regions[b] || (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1);
}

/** All cells excluded by a stone on `cell`. */
export function peers(p: Pick<Puzzle, 'size' | 'regions'>, cell: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < p.regions.length; i++) if (sees(p, cell, i)) out.push(i);
  return out;
}

export function conflictPairs(p: Pick<Puzzle, 'size' | 'regions'>, stones: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < stones.length; i++)
    for (let j = i + 1; j < stones.length; j++) if (sees(p, stones[i], stones[j])) out.push([stones[i], stones[j]]);
  return out;
}

export function isSolved(p: Pick<Puzzle, 'size' | 'regions'>, stones: number[]): boolean {
  return stones.length === p.size && conflictPairs(p, stones).length === 0;
}

export function solutionCells(p: Puzzle): number[] {
  return p.solution.map((c, r) => r * p.size + c);
}

/** Orthogonal neighbours. */
export function neighbours(n: number, cell: number): number[] {
  const r = (cell / n) | 0, c = cell % n;
  const out: number[] = [];
  if (r > 0) out.push(cell - n);
  if (c < n - 1) out.push(cell + 1);
  if (r < n - 1) out.push(cell + n);
  if (c > 0) out.push(cell - 1);
  return out;
}
