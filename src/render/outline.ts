/** Region outlines on the cell grid, inset and rounded, as canvas paths. */
type Pt = [x: number, y: number];

/** Closed loops of grid corners around a region. Outer loops run clockwise, holes counter-clockwise. */
export function traceRegion(size: number, regions: readonly number[], region: number): Pt[][] {
  const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size && regions[r * size + c] === region;
  const edges = new Map<string, Pt[]>(); // start -> ends
  const add = (a: Pt, b: Pt) => {
    const k = a.join();
    const list = edges.get(k);
    if (list) list.push(b);
    else edges.set(k, [b]);
  };
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      if (!inside(r, c)) continue;
      if (!inside(r - 1, c)) add([c, r], [c + 1, r]);
      if (!inside(r, c + 1)) add([c + 1, r], [c + 1, r + 1]);
      if (!inside(r + 1, c)) add([c + 1, r + 1], [c, r + 1]);
      if (!inside(r, c - 1)) add([c, r + 1], [c, r]);
    }
  const loops: Pt[][] = [];
  while (edges.size) {
    const first = edges.keys().next().value!.split(',').map(Number) as Pt;
    const loop: Pt[] = [];
    let at = first;
    let dir: Pt | null = null;
    do {
      const ends = edges.get(at.join())!;
      // Where two cells touch by a corner only, turn right so the loops stay apart.
      let pick = 0;
      if (ends.length > 1 && dir) {
        const [dx, dy] = dir;
        pick = ends.findIndex((e) => e[0] - at[0] === -dy && e[1] - at[1] === dx);
        if (pick < 0) pick = 0;
      }
      const to = ends.splice(pick, 1)[0];
      if (!ends.length) edges.delete(at.join());
      const d: Pt = [to[0] - at[0], to[1] - at[1]];
      if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) loop.push(at);
      dir = d;
      at = to;
    } while (at[0] !== first[0] || at[1] !== first[1]);
    // The start may sit in the middle of a straight edge.
    const [a, b, z] = [loop[0], loop[1], loop[loop.length - 1]];
    if ((a[0] === b[0] && a[0] === z[0]) || (a[1] === b[1] && a[1] === z[1])) loop.shift();
    loops.push(loop);
  }
  return loops;
}

/** Clockwise loops shrink by `inset`, holes grow by it. */
export function roundedPath(loops: Pt[][], cell: number, inset: number, radius: number): Path2D {
  const out = new Path2D();
  for (const loop of loops) {
    const n = loop.length;
    const pts = loop.map((p, i): Pt => {
      const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n];
      const d1: Pt = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])];
      const d2: Pt = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])];
      return [p[0] * cell + inset * (-d1[1] - d2[1]), p[1] * cell + inset * (d1[0] + d2[0])];
    });
    const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = mid(pts[n - 1], pts[0]);
    out.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], b = pts[(i + 1) % n];
      out.arcTo(p[0], p[1], b[0], b[1], radius);
    }
    out.closePath();
  }
  return out;
}
