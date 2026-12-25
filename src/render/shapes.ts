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

/** A rounded bar between two points. */
function bar(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const l = Math.hypot(x2 - x1, y2 - y1), nx = (-(y2 - y1) / l) * r, ny = ((x2 - x1) / l) * r;
  return `M${f(x1 - nx)},${f(y1 - ny)}L${f(x2 - nx)},${f(y2 - ny)}A${r},${r} 0 0 1 ${f(x2 + nx)},${f(y2 + ny)}L${f(x1 + nx)},${f(y1 + ny)}A${r},${r} 0 0 1 ${f(x1 - nx)},${f(y1 - ny)}Z`;
}
/** Ellipse, optionally tilted by `deg`. */
function oval(x: number, y: number, rx: number, ry: number, deg = 0): string {
  const c = Math.cos((deg * Math.PI) / 180) * rx, s = Math.sin((deg * Math.PI) / 180) * rx;
  return `M${f(x - c)},${f(y - s)}A${rx},${ry} ${deg} 1 1 ${f(x + c)},${f(y + s)}A${rx},${ry} ${deg} 1 1 ${f(x - c)},${f(y - s)}Z`;
}
const box = (x1: number, y1: number, x2: number, y2: number, r: number) => roundedPoly([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], r);
const dots = (r: number, ...at: Pt[]) => at.map(([x, y]) => circle(x, y, r)).join('');
const pick = (set: Shape[], id: string) => set.find((s) => s.id === id)!;

export const CHRISTMAS: Shape[] = [
  pick(BOTANY, 'spruce'),
  pick(GEOMETRY, 'star'),
  { id: 'bauble', d: circle(0, 9, 38) + box(-11, -47, 11, -24, 4), detail: 'M-36,0Q0,14 36,0M-34,20Q0,34 34,20' },
  { id: 'gift', d: box(-38, -18, 38, 45, 7) + dots(14, [-14, -31], [14, -31]), detail: 'M0,-18L0,45M-38,10L38,10' },
  { id: 'bell', d: 'M0,-47C22,-47 28,-28 29,-8C30,10 34,18 43,26Q46,34 38,34L-38,34Q-46,34 -43,26C-34,18 -30,10 -29,-8C-28,-28 -22,-47 0,-47Z' + circle(0, 38, 11), detail: 'M-34,18L34,18' },
  { id: 'mitten', d: 'M-32,44L-32,-18C-32,-38 -20,-47 -6,-47C10,-47 20,-36 20,-18L20,-6C26,-14 34,-18 41,-12C47,-6 44,2 38,8L20,26L20,44Q20,48 16,48L-28,48Q-32,48 -32,44Z', detail: 'M-32,28L20,28' },
  { id: 'snowflake', d: [0, 60, 120].map((a) => { const x = Math.sin((a * Math.PI) / 180) * 40, y = Math.cos((a * Math.PI) / 180) * 40; return bar(-x, -y, x, y, 7) + dots(10, [-x, -y], [x, y]); }).join('') },
  { id: 'gingerbread', d: circle(0, -29, 19) + roundedPoly([[-14, -16], [14, -16], [43, -12], [43, 6], [17, 9], [30, 44], [10, 48], [0, 28], [-10, 48], [-30, 44], [-17, 9], [-43, 6], [-43, -12]], 8), detail: dots(2, [-7, -32], [7, -32], [0, 0], [0, 14]) + 'M-7,-23Q0,-18 7,-23' },
  { id: 'candle', d: box(-18, -8, 18, 48, 5) + bar(0, -4, 0, -14, 4) + 'M0,-50C10,-37 14,-31 14,-24A14,13 0 0 1 -14,-24C-14,-31 -10,-37 0,-50Z', detail: 'M-18,14L18,2M-18,34L18,22' },
  { id: 'stocking', d: 'M-20,-47L14,-47Q18,-47 18,-43L18,6C18,14 40,18 42,32C43,44 34,47 26,47L-4,47C-22,47 -24,34 -24,22L-24,-43Q-24,-47 -20,-47Z', detail: 'M-24,-28L18,-28' },
];

export const SEA: Shape[] = [
  { id: 'fish', d: 'M-46,0C-36,-28 -4,-36 18,-14L40,-31Q47,-34 46,-26L41,0L46,26Q47,34 40,31L18,14C-4,36 -36,28 -46,0Z', detail: circle(-24, -6, 3) + 'M-8,-18Q4,0 -8,18' },
  { id: 'starfish', d: star(5, 50, 27, [14, 10]), detail: dots(2, [0, -26], [0, 0], [23, -7], [-23, -7], [14, 20], [-14, 20]) },
  { id: 'shell', d: 'M-14,46Q-16,36 -22,30C-44,18 -50,-4 -40,-16C-38,-30 -26,-36 -18,-36C-10,-46 10,-46 18,-36C26,-36 38,-30 40,-16C50,-4 44,18 22,30Q16,36 14,46Z', detail: 'M0,34L0,-28M-8,32L-20,-20M8,32L20,-20M-14,28L-34,-4M14,28L34,-4' },
  { id: 'jellyfish', d: 'M-42,2C-42,-32 -22,-47 0,-47C22,-47 42,-32 42,2Q42,10 34,10L-34,10Q-42,10 -42,2Z' + bar(-26, 6, -26, 38, 7) + bar(0, 6, 0, 42, 7) + bar(26, 6, 26, 38, 7), detail: dots(3, [-13, -12], [13, -12]) + 'M-6,-4Q0,1 6,-4' },
  { id: 'whale', d: 'M-47,6C-47,-16 -28,-28 -6,-28C14,-28 22,-14 28,-8L29,-22Q18,-30 20,-38Q28,-42 35,-32Q42,-42 49,-38Q51,-30 42,-22L41,6C40,26 22,37 -4,37C-30,37 -47,26 -47,6Z', detail: circle(-27, 1, 3) + 'M-45,14Q-22,26 6,14' },
  { id: 'crab', d: oval(0, 16, 32, 21) + dots(15, [-33, -24], [33, -24]) + bar(-26, 4, -34, -14, 6) + bar(26, 4, 34, -14, 6) + dots(7, [-10, -10], [10, -10], [-38, 22], [38, 22], [-30, 38], [30, 38]), detail: 'M-12,20Q0,30 12,20M-33,-39L-33,-24M33,-39L33,-24' },
  { id: 'turtle', d: circle(0, 4, 31) + circle(0, -36, 13) + oval(-33, -16, 14, 9, 35) + oval(33, -16, 14, 9, -35) + oval(-27, 33, 12, 8, -40) + oval(27, 33, 12, 8, 40), detail: 'M0,-14L16,-5L16,13L0,22L-16,13L-16,-5ZM0,-14L0,-26M16,-5L27,-10M16,13L27,18M0,22L0,34M-16,13L-27,18M-16,-5L-27,-10' },
  { id: 'anchor', d: circle(0, -36, 13) + box(-8, -30, 8, 44, 3) + box(-25, -20, 25, -5, 6) + 'M-47,8L-31,8C-28,24 -16,32 0,32C16,32 28,24 31,8L47,8C46,34 26,49 0,49C-26,49 -46,34 -47,8Z' },
  { id: 'coral', d: bar(0, 42, 0, 6, 9) + bar(0, 14, -28, -8, 8) + bar(-28, -8, -42, -24, 7) + bar(-28, -8, -22, -38, 7) + bar(0, 14, 26, -6, 8) + bar(26, -6, 42, -20, 7) + bar(26, -6, 22, -36, 7) + bar(0, 8, 0, -42, 7) + bar(-16, 44, 16, 44, 6) },
  { id: 'bubbles', d: circle(-12, 12, 33) + circle(29, -27, 17), detail: 'M-32,8A21,21 0 0 1 -16,-10M20,-29A10,10 0 0 1 27,-36' },
];

export const FIRE: Shape[] = [
  { id: 'flame', d: 'M2,-50C8,-34 34,-20 36,8C38,34 20,48 0,48C-20,48 -38,34 -36,10C-35,-4 -26,-12 -22,-24C-14,-20 -10,-14 -9,-8C0,-18 4,-34 2,-50Z', detail: 'M0,44C-14,38 -14,24 0,8C14,24 14,38 0,44Z' },
  { id: 'volcano', d: roundedPoly([[-15, -20], [15, -20], [48, 45], [-48, 45]], 8) + dots(11, [-9, -32], [9, -37]), detail: 'M-17,-10Q-12,10 -5,-4Q2,18 8,-2Q13,8 17,-10' },
  { id: 'gem', d: roundedPoly([[-26, -38], [26, -38], [47, -10], [0, 46], [-47, -10]], 6), detail: 'M-46,-10L46,-10M-16,-10L0,44L16,-10L0,-37L-16,-10' },
  { id: 'egg', d: 'M0,-48C22,-48 36,-16 36,10C36,34 20,47 0,47C-20,47 -36,34 -36,10C-36,-16 -22,-48 0,-48Z', detail: 'M-34,4L-20,-8L-8,6L6,-8L20,6L34,-6' },
  { id: 'hammer', d: box(-40, -44, 40, -8, 8) + box(-9, -14, 9, 48, 5), detail: 'M-24,-44L-24,-8M24,-44L24,-8' },
  { id: 'meteor', d: circle(-13, 14, 31) + roundedPoly([[-22, -16], [47, -47], [17, 24]], 4), detail: dots(4, [-22, 8], [-4, 24], [-6, 4]) },
  { id: 'bone', d: bar(-20, 20, 20, -20, 10) + dots(13, [-32, 18], [-18, 32], [32, -18], [18, -32]) },
  { id: 'crown', d: roundedPoly([[-45, -30], [-21, -4], [0, -42], [21, -4], [45, -30], [36, 38], [-36, 38]], 6), detail: 'M-36,22L36,22' },
  { id: 'chili', d: 'M18,-30C40,-32 46,-8 34,12C18,38 -12,48 -42,44Q-48,42 -42,37C-18,30 -6,14 0,-6C4,-20 8,-28 18,-30Z' + bar(20, -28, 28, -44, 6) },
  { id: 'shield', d: 'M0,-48C14,-40 28,-37 40,-36C42,0 30,32 0,48C-30,32 -42,0 -40,-36C-28,-37 -14,-40 0,-48Z', detail: 'M0,-46L0,46M-39,-6L39,-6' },
];

export const SPACE: Shape[] = [
  { id: 'planet', d: circle(0, 0, 31) + oval(0, 0, 50, 11, -20), detail: 'M-46,18C-20,24 34,6 47,-16' },
  { id: 'rocket', d: 'M0,-50C18,-34 22,-12 20,8L36,26Q38,38 30,38L14,30L-14,30L-30,38Q-38,38 -36,26L-20,8C-22,-12 -18,-34 0,-50Z' + roundedPoly([[-10, 28], [10, 28], [0, 50]], 3), detail: circle(0, -12, 8) },
  { id: 'sparkle', d: star(4, 50, 18, [6, 6]) },
  { ...pick(GEOMETRY, 'moon'), detail: dots(4, [-24, 0], [-10, 24], [-22, -20]) },
  { id: 'ufo', d: oval(0, 12, 48, 17) + oval(0, -8, 25, 25), detail: 'M-26,2Q0,12 26,2' + dots(2, [-26, 14], [0, 20], [26, 14]) },
  { id: 'alien', d: 'M0,-46C30,-46 43,-28 39,-4C34,22 14,46 0,46C-14,46 -34,22 -39,-4C-43,-28 -30,-46 0,-46Z', detail: oval(-16, -4, 7, 11, -30) + oval(16, -4, 7, 11, 30) + 'M-5,26L5,26' },
  pick(BOTANY, 'sun'),
  { id: 'comet', d: roundedPoly([[-6, 34], [-49, -8], [-26, -14], [-46, -46], [-14, -26], [-8, -49], [34, -6]], 5) + circle(15, 15, 30), detail: dots(4, [8, 10], [24, 20], [10, 28]) },
  { id: 'satellite', d: box(-14, -22, 14, 22, 5) + box(-49, -16, -20, 16, 4) + box(20, -16, 49, 16, 4) + bar(-22, 0, 22, 0, 5) + bar(0, 20, 0, 38, 4) + circle(0, 41, 8), detail: 'M-34,-16L-34,16M34,-16L34,16' },
  { id: 'helmet', d: circle(0, -8, 39) + box(-30, 22, 30, 47, 7), detail: oval(0, -8, 27, 20) + 'M-14,-14Q-10,-20 -2,-20' },
];

export const CANDY: Shape[] = [
  { id: 'candy', d: circle(0, 0, 26) + roundedPoly([[-49, -23], [-16, -6], [-16, 6], [-49, 23], [-41, 0]], 4) + roundedPoly([[16, -6], [49, -23], [41, 0], [49, 23], [16, 6]], 4), detail: 'M-12,-20Q2,0 -12,20M4,-24Q18,0 4,24' },
  { id: 'icecream', d: roundedPoly([[-27, -4], [27, -4], [0, 50]], 5) + circle(0, -20, 29), detail: 'M-26,2L26,2M-14,8L6,34M14,8L-6,34' },
  { id: 'donut', d: circle(0, 0, 47) + 'M-19,0a19,19 0 1 0 38,0a19,19 0 1 0 -38,0Z', detail: 'M-30,-16L-24,-22M0,-36L8,-35M28,-18L32,-10M30,16L24,22M-4,34L4,35M-34,8L-31,16' },
  { id: 'cupcake', d: roundedPoly([[-31, 6], [31, 6], [22, 48], [-22, 48]], 5) + dots(18, [-19, -2], [19, -2]) + circle(0, -14, 23) + circle(0, -42, 8), detail: 'M-14,16L-10,44M14,16L10,44M0,16L0,44M-34,10L34,10' },
  { id: 'popsicle', d: 'M-26,-22A26,26 0 0 1 26,-22L26,22Q26,28 20,28L-20,28Q-26,28 -26,22Z' + box(-8, 22, 8, 50, 6), detail: 'M-9,-20L-9,12M9,-20L9,12' },
  { id: 'cherries', d: circle(-20, 25, 22) + circle(23, 21, 22) + bar(-18, 8, 6, -40, 4) + bar(21, 4, 6, -40, 4) + oval(26, -39, 17, 9, 12) },
  { id: 'strawberry', d: 'M0,49C-16,43 -43,10 -39,-10C-36,-26 -16,-29 0,-23C16,-29 36,-26 39,-10C43,10 16,43 0,49Z' + roundedPoly([[-27, -37], [-8, -33], [0, -50], [8, -33], [27, -37], [12, -17], [-12, -17]], 4), detail: 'M-20,-4L-19,1M0,0L0,5M20,-4L19,1M-11,14L-10,19M11,14L10,19M0,28L0,33' },
  { id: 'lollipop', d: circle(0, -16, 33) + bar(0, 10, 0, 45, 5), detail: 'M0,-16C6,-22 12,-14 6,-8C-4,0 -18,-10 -12,-24C-4,-40 20,-34 22,-14' },
  pick(GEOMETRY, 'heart'),
  { id: 'chocolate', d: box(-33, -45, 33, 45, 7), detail: 'M0,-45L0,45M-33,-15L33,-15M-33,15L33,15' },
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
