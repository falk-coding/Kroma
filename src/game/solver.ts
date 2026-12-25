/**
 * Exhaustive backtracking solver. Goes row by row with bitmasks for used columns and regions.
 * Stops as soon as `limit` solutions are found, so `findSolutions(.., 2)` is a cheap uniqueness test.
 */
export function findSolutions(size: number, regions: readonly number[], limit = 2): number[][] {
  const out: number[][] = [];
  const cols = new Array<number>(size).fill(-1);
  const walk = (row: number, usedCols: number, usedRegions: number): boolean => {
    if (row === size) {
      out.push(cols.slice());
      return out.length >= limit;
    }
    const prev = row > 0 ? cols[row - 1] : -9;
    for (let c = 0; c < size; c++) {
      if (usedCols & (1 << c) || Math.abs(c - prev) <= 1) continue;
      const g = 1 << regions[row * size + c];
      if (usedRegions & g) continue;
      cols[row] = c;
      if (walk(row + 1, usedCols | (1 << c), usedRegions | g)) return true;
    }
    return false;
  };
  walk(0, 0, 0);
  return out;
}

export function hasUniqueSolution(size: number, regions: readonly number[]): boolean {
  return findSolutions(size, regions, 2).length === 1;
}
