/** Every form is a path in a box from -50 to 50. The same strings drive canvas (Path2D) and SVG icons. */
export interface Shape {
  id: string;
  d: string;
  /** Lines scratched into the clay. */
  detail?: string;
}

type Pt = [x: number, y: number];
const f = (n: number) => +n.toFixed(2);

/** Closed polygon with rounded corners. */
export function roundedPoly(points: Pt[], radius: number | number[]): string {
  const n = points.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = points[i], a = points[(i + n - 1) % n], b = points[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const want = Array.isArray(radius) ? radius[i % radius.length] : radius;
    const r = Math.min(want, la / 2, lb / 2);
    const s: Pt = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r];
    const e: Pt = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    d += `${i ? 'L' : 'M'}${f(s[0])},${f(s[1])}Q${f(p[0])},${f(p[1])} ${f(e[0])},${f(e[1])}`;
  }
  return d + 'Z';
}

function star(count: number, outer: number, inner: number, radius: number | number[]): string {
  return roundedPoly(
    Array.from({ length: count * 2 }, (_, i): Pt => {
      const a = (Math.PI * i) / count - Math.PI / 2, r = i % 2 ? inner : outer;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }),
    radius,
  );
}

export function circle(x: number, y: number, r: number): string {
  return `M${f(x - r)},${f(y)}a${r},${r} 0 1 1 ${2 * r},0a${r},${r} 0 1 1 ${-2 * r},0Z`;
}

const mirror = (right: Pt[]): Pt[] => [...right, ...right.map(([x, y]): Pt => [-x, y]).reverse()];

export const GEOMETRY: Shape[] = [
  { id: 'circle', d: circle(0, 0, 41) },
  { id: 'square', d: roundedPoly([[-37, -37], [37, -37], [37, 37], [-37, 37]], 11) },
  { id: 'triangle', d: roundedPoly([[0, -48], [48, 36], [-48, 36]], 14) },
  { id: 'star', d: star(5, 49, 24, [9, 5]) },
  { id: 'plus', d: roundedPoly([[-15, -43], [15, -43], [15, -15], [43, -15], [43, 15], [15, 15], [15, 43], [-15, 43], [-15, 15], [-43, 15], [-43, -15], [-15, -15]], 7) },
  { id: 'heart', d: 'M0,42C-10,36 -46,10 -46,-13C-46,-30 -34,-40 -22,-40C-12,-40 -4,-34 0,-26C4,-34 12,-40 22,-40C34,-40 46,-30 46,-13C46,10 10,36 0,42Z' },
  { id: 'moon', d: 'M10,-44C-20,-46 -43,-26 -43,1C-43,27 -22,46 4,46C22,46 36,37 42,24C44,19 40,16 35,17C10,22 -8,6 -8,-12C-8,-22 -3,-29 9,-35C15,-38 15,-43 10,-44Z' },
  { id: 'drop', d: 'M0,-48C5,-48 8,-42 13,-34C22,-20 37,-4 37,12A37,35 0 0 1 -37,12C-37,-4 -22,-20 -13,-34C-8,-42 -5,-48 0,-48Z' },
  { id: 'hourglass', d: roundedPoly([[-40, -43], [40, -43], [11, 0], [40, 43], [-40, 43], [-11, 0]], [9, 9, 7]) },
  { id: 'bolt', d: roundedPoly([[12, -50], [-34, 8], [-6, 8], [-14, 50], [34, -12], [6, -12]], 6) },
];

export const BOTANY: Shape[] = [
  { id: 'leaf', d: 'M-42,43C-46,38 -38,32 -36,27C-46,-12 -14,-44 38,-44C43,-44 45,-41 45,-37C46,12 16,42 -22,34C-28,34 -36,48 -42,43Z', detail: 'M-34,34C-14,14 8,-6 28,-26M-10,11L-8,-14M8,-7L8,-26M-10,11L14,14M8,-7L28,-6' },
  { id: 'flower', d: circle(0, 0, 20) + [0, 1, 2, 3, 4].map((i) => circle(Math.sin((i * 2 * Math.PI) / 5) * 27, -Math.cos((i * 2 * Math.PI) / 5) * 27, 19)).join(''), detail: circle(0, 0, 11) },
  { id: 'mushroom', d: 'M-46,2C-46,-28 -26,-46 0,-46C26,-46 46,-28 46,2C46,10 36,11 16,11C17,22 19,30 19,36C19,43 12,45 0,45C-12,45 -19,43 -19,36C-19,30 -17,22 -16,11C-36,11 -46,10 -46,2Z', detail: circle(-18, -14, 6) + circle(10, -24, 7) + circle(24, -7, 4) },
  { id: 'spruce', d: roundedPoly(mirror([[0.1, -50], [26, -17], [15, -17], [36, 9], [22, 9], [45, 35], [8, 35], [8, 48]]), 5) },
  { id: 'tulip', d: 'M0,45C-32,45 -44,18 -41,-34C-41,-41 -35,-42 -31,-37L-18,-21L-5,-42C-2,-46 2,-46 5,-42L18,-21L31,-37C35,-42 41,-41 41,-34C44,18 32,45 0,45Z', detail: 'M-18,-14C-16,10 -10,24 0,32C10,24 16,10 18,-14' },
  { id: 'acorn', d: 'M-7,-37L-6,-46Q0,-52 6,-46L7,-37C30,-36 43,-24 43,-11C43,-5 40,-3 33,-3C33,22 16,38 4,46Q0,49 -4,46C-16,38 -33,22 -33,-3C-40,-3 -43,-5 -43,-11C-43,-24 -30,-36 -7,-37Z', detail: 'M-33,-3L33,-3' },
  { id: 'apple', d: 'M0,-20C-8,-29 -44,-32 -44,4C-44,30 -26,47 -10,45Q0,42 10,45C26,47 44,30 44,4C44,-32 8,-29 0,-20ZM3,-27C2,-42 14,-50 30,-49C31,-34 19,-26 3,-27Z' },
  { id: 'sun', d: star(9, 49, 33, [6, 5]), detail: circle(0, 0, 17) },
  { id: 'clover', d: circle(0, -23, 21) + circle(-23, 9, 21) + circle(23, 9, 21) + 'M-9,-8L9,-8C7,18 10,32 16,44C12,48 2,48 -1,45C-6,30 -6,10 -9,-8Z' },
  { id: 'carrot', d: roundedPoly([[-24, -16], [24, -16], [27, -4], [4, 48], [-4, 48], [-27, -4]], 10) + roundedPoly([[-9, -12], [-24, -42], [-8, -34], [0, -50], [8, -34], [24, -42], [9, -12]], 5) },
];

/** The wordmark, cut from the same clay as the stones. `y` moves a letter from the middle of the x-height. */
const P = 'M-36,-42Q-36,-48 -30,-48L2,-48A34,34 0 0 1 2,20L-12,20L-12,42Q-12,48 -18,48L-30,48Q-36,48 -36,42ZM-12,-14a14,14 0 1 0 28,0a14,14 0 1 0 -28,0Z';
const Q = 'M36,-42Q36,-48 30,-48L-2,-48A34,34 0 0 0 -2,20L12,20L12,42Q12,48 18,48L30,48Q36,48 36,42ZM-16,-14a14,14 0 1 1 28,0a14,14 0 1 1 -28,0Z';
const I = circle(0, -36, 14) + roundedPoly([[-12, -14], [12, -14], [12, 50], [-12, 50]], 6);
const N = 'M-35,-28Q-35,-34 -29,-34L1,-34A34,34 0 0 1 35,0L35,28Q35,34 29,34L18,34Q12,34 12,28L12,0A12,12 0 0 0 -12,0L-12,28Q-12,34 -18,34L-29,34Q-35,34 -35,28Z';
const HYPHEN = roundedPoly([[-17, -10], [17, -10], [17, 10], [-17, 10]], 6);
export const WORDMARK: { d: string; w: number; y: number }[] = [
  { d: P, w: 72, y: 14 }, { d: I, w: 28, y: -16 }, { d: Q, w: 72, y: 14 }, { d: I, w: 28, y: -16 },
  { d: HYPHEN, w: 34, y: 4 },
  { d: N, w: 70, y: 0 }, { d: I, w: 28, y: -16 }, { d: Q, w: 72, y: 14 }, { d: I, w: 28, y: -16 },
];
