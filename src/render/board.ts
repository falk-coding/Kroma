import { Rng } from '../game/rng.ts';
import type { Puzzle } from '../game/rules.ts';
import { roundedPath, traceRegion } from './outline.ts';
import { Particles } from './particles.ts';
import { path, stoneSprite } from './stone.ts';
import { alpha, fieldColor, isDeep, mix, type Theme } from './themes.ts';

export type CellLook = 'empty' | 'cross' | 'auto' | 'locked' | 'stone';

interface Cell {
  look: CellLook;
  /** Stone spring. */
  s: number; v: number;
  /** Cross ink, 0..1, and its start delay in seconds. */
  x: number; wait: number;
  shake: number;
  /** Danger glow. */
  hot: number;
  /** Win wave start, seconds from now, or null. */
  hop: number | null;
}

export interface Overlay {
  /** Lit area. Everything else dims. */
  focus: number[];
  /** Cells the hint is about. */
  target: number[];
  kind: 'place' | 'cross' | 'wrong';
}

/** Which form and glaze each region gets: stable per puzzle, varied between puzzles. */
export function dress(p: Puzzle): number[] {
  return new Rng(p.regions.join('')).shuffle(p.size > 9 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, p.size);
}

/** Extra canvas around the tray, as a share of the tray, so particles can fly past the edge. */
export const BLEED = 0.08;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Draws one puzzle. It is told what each cell looks like and works out the motion itself. */
export class BoardView {
  readonly canvas: HTMLCanvasElement;
  puzzle: Puzzle | null = null;
  look: number[] = [];
  theme: Theme;
  bold = false;
  cursor: number | null = null;
  private g: CanvasRenderingContext2D;
  private cells: Cell[] = [];
  private base: HTMLCanvasElement | null = null;
  private outlines: Path2D[] = [];
  private particles = new Particles();
  private overlay: Overlay | null = null;
  private dim = 0;
  private lastOverlay: Overlay | null = null;
  private beacon: number | null = null;
  private beaconTaps = 1;
  private beaconAt = 0;
  private held = new Set<number>();
  private raf = 0;
  private last = 0;
  private clock = 0;
  /** Canvas side, tray side and tray offset in device pixels. */
  private full = 0;
  private px = 0;
  private off = 0;
  private readonly bleed: number;
  private pad = 0;
  private cell = 0;
  private ro: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, theme: Theme, bleed = 0) {
    this.bleed = bleed;
    this.canvas = canvas;
    this.theme = theme;
    this.g = canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
  }

  destroy(): void {
    this.ro.disconnect();
    cancelAnimationFrame(this.raf);
  }

  show(p: Puzzle): void {
    this.puzzle = p;
    this.look = dress(p);
    this.cells = p.regions.map(() => ({ look: 'empty', s: 0, v: 0, x: 0, wait: 0, shake: 0, hot: 0, hop: null }));
    this.particles.clear();
    this.overlay = this.lastOverlay = null;
    this.dim = 0;
    this.beacon = null;
    this.held.clear();
    this.resize();
  }

  setTheme(t: Theme, bold: boolean): void {
    this.theme = t;
    this.bold = bold;
    this.base = null;
    this.wake();
  }

  /** Move to a new state. New crosses ripple outwards from `origin`. */
  sync(looks: CellLook[], origin?: number, instant = false): void {
    const n = this.puzzle!.size;
    this.cells.forEach((c, i) => {
      const to = looks[i];
      const wasX = isCross(c.look), isX = isCross(to);
      if (isX && !wasX)
        c.wait = origin === undefined || to !== 'auto' || reduced.matches ? 0 : 0.05 + 0.045 * Math.hypot(((i / n) | 0) - ((origin / n) | 0), (i % n) - (origin % n));
      if (to === 'stone' && c.look !== 'stone') {
        c.s = 0.25;
        c.v = 9;
      }
      c.look = to;
      if (instant || reduced.matches) {
        c.s = to === 'stone' ? 1 : 0;
        c.v = 0;
        c.x = isX ? 1 : 0;
        c.wait = 0;
      }
    });
    this.wake();
  }

  /** Cells that clash right now. They glow until the clash is gone. */
  setConflicts(cells: number[]): void {
    this.held = new Set(cells);
    this.wake();
  }
  shake(cells: number[]): void {
    for (const c of cells) {
      this.cells[c].shake = reduced.matches ? 0 : 1;
      this.cells[c].hot = 1;
    }
    this.wake();
  }
  /** Small wiggle without the danger colour. */
  nudge(cell: number): void {
    this.cells[cell].shake = reduced.matches ? 0 : 0.5;
    this.wake();
  }
  setOverlay(o: Overlay | null): void {
    this.overlay = o;
    if (o) this.lastOverlay = o;
    this.wake();
  }
  setBeacon(cell: number | null, taps = 1): void {
    this.beacon = cell;
    this.beaconTaps = taps;
    this.beaconAt = this.clock;
    this.wake();
  }
  burst(cell: number, count: number, power = 1): void {
    if (reduced.matches) return;
    const { x, y } = this.center(cell);
    const f = this.look[this.puzzle!.regions[cell]];
    this.particles.burst(x, y, this.cell, this.theme.glaze[f], this.theme.shapes[f].d, count, power);
    this.wake();
  }
  /** Every stone hops in turn. */
  celebrate(stones: number[], step: number): void {
    stones.forEach((c, i) => {
      if (!reduced.matches) this.cells[c].hop = -i * step;
    });
    this.wake();
  }

  /** Cell under a pointer event, or null. */
  hit(clientX: number, clientY: number): number | null {
    if (!this.puzzle) return null;
    const r = this.canvas.getBoundingClientRect();
    const k = this.full / r.width;
    const c = Math.floor(((clientX - r.left) * k - this.pad - this.off) / this.cell);
    const y = Math.floor(((clientY - r.top) * k - this.pad - this.off) / this.cell);
    const n = this.puzzle.size;
    return c >= 0 && y >= 0 && c < n && y < n ? y * n + c : null;
  }

  private center(cell: number) {
    const n = this.puzzle!.size;
    return { x: this.pad + ((cell % n) + 0.5) * this.cell, y: this.pad + (((cell / n) | 0) + 0.5) * this.cell };
  }

  private resize(): void {
    const w = this.canvas.clientWidth;
    if (!w || !this.puzzle) return;
    this.full = this.canvas.width = this.canvas.height = Math.round(w * Math.min(3, devicePixelRatio || 1));
    this.px = Math.round(this.full / (1 + 2 * this.bleed));
    this.off = Math.round((this.full - this.px) / 2);
    this.pad = Math.round(this.px * 0.022);
    this.cell = (this.px - 2 * this.pad) / this.puzzle.size;
    this.base = null;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
    this.frame(performance.now());
  }

  private wake(): void {
    if (!this.raf && this.puzzle && this.px) {
      this.last = 0;
      this.raf = requestAnimationFrame((t) => this.frame(t));
    }
  }

  /** Tray, fields and grid lines: redrawn only when size or theme changes. */
  private paintBase(): HTMLCanvasElement {
    const { theme: t, cell, pad, px } = this;
    const p = this.puzzle!;
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const g = cv.getContext('2d')!;
    g.fillStyle = mix(t.bg, '#000000', 0.42);
    g.beginPath();
    g.roundRect(0, 0, px, px, px * 0.045);
    g.fill();
    g.translate(pad, pad);
    const gap = Math.max(1, cell * 0.035);
    this.outlines = [];
    for (let r = 0; r < p.size; r++) {
      const color = fieldColor(t, this.look[r]);
      const o = roundedPath(traceRegion(p.size, p.regions, r), cell, gap, cell * 0.2);
      this.outlines.push(o);
      g.save();
      g.translate(0, gap * 1.1);
      g.fillStyle = mix(color, '#000000', 0.35);
      g.fill(o);
      g.restore();
      g.fillStyle = color;
      g.fill(o);
    }
    return cv;
  }

  private frame(now: number): void {
    this.raf = 0;
    const p = this.puzzle;
    if (!p) return;
    const dt = this.last ? Math.min(0.04, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.clock += dt;
    const { g, theme: t, cell } = this;
    let live = false;
    this.base ??= this.paintBase();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.full, this.full);
    g.translate(this.off, this.off);
    g.drawImage(this.base, 0, 0);

    const stones: number[] = [];
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      const f = this.look[p.regions[i]];
      const { x, y } = this.center(i);
      // Stone spring
      const goal = c.look === 'stone' ? 1 : 0;
      if (c.s !== goal || c.v !== 0) {
        if (goal) {
          c.v += ((1 - c.s) * 520 - c.v * 21) * dt;
          c.s += c.v * dt;
          if (Math.abs(1 - c.s) < 0.002 && Math.abs(c.v) < 0.02) [c.s, c.v] = [1, 0];
        } else {
          c.s = Math.max(0, c.s - dt * 8);
          c.v = 0;
        }
        live = true;
      }
      // Cross ink
      const ink = isCross(c.look) ? 1 : 0;
      if (c.x !== ink) {
        if (c.wait > 0) c.wait -= dt;
        else c.x = ink ? Math.min(1, c.x + dt * 7) : Math.max(0, c.x - dt * 9);
        live = true;
      }
      const hotGoal = this.held.has(i) ? 1 : 0;
      if (c.hot !== hotGoal && !(c.shake > 0)) {
        c.hot = hotGoal ? 1 : Math.max(0, c.hot - dt * 2.4);
        live = true;
      }
      let dx = 0;
      if (c.shake > 0) {
        dx = Math.sin(this.clock * 48) * cell * 0.07 * c.shake;
        c.shake = Math.max(0, c.shake - dt * 2.3);
        live = true;
      }
      // Open cells are raised pads in the field's colour. Crossing one out presses it down.
      const field = fieldColor(t, f);
      const up = 1 - c.x;
      const half = cell * 0.415;
      g.beginPath();
      g.roundRect(x + dx - half, y - half, half * 2, half * 2, cell * 0.17);
      g.fillStyle = mix(field, '#000000', 0.13 + 0.05 * up);
      g.fill();
      if (up > 0.01) {
        const lift = cell * 0.055 * up;
        g.beginPath();
        g.roundRect(x + dx - half, y - half - lift, half * 2, half * 2 - lift * 0.2, cell * 0.17);
        g.fillStyle = alpha(mix(field, '#ffffff', t.dark ? 0.12 : 0.24), up);
        g.fill();
      }
      if (c.hot > 0) {
        g.fillStyle = alpha(t.danger, 0.75 * c.hot);
        g.beginPath();
        g.roundRect(x + dx - half, y - half, half * 2, half * 2, cell * 0.17);
        g.fill();
      }
      // Optional: the form printed in every open cell, for reading the board without colour
      const print = this.bold ? up * (1 - Math.min(1, c.s)) : 0;
      if (print > 0.01) {
        const k = (cell / 100) * 0.4;
        g.save();
        g.translate(x + dx, y - cell * 0.03);
        g.scale(k, k);
        g.fillStyle = alpha(mix(t.glaze[f], t.dark ? '#ffffff' : '#000000', 0.35), print);
        g.fill(path(t.shapes[f].d));
        g.restore();
      }
      if (c.x > 0) {
        const r = cell * (c.look === 'auto' ? 0.12 : 0.17);
        g.save();
        g.translate(x + dx, y);
        g.lineCap = 'round';
        g.lineWidth = cell * (c.look === 'auto' ? 0.065 : 0.1);
        g.strokeStyle = c.look === 'locked' ? t.danger : isDeep(field) || t.dark ? mix(field, '#ffffff', 0.6) : mix(field, '#000000', 0.52);
        g.globalAlpha = c.look === 'auto' ? 0.6 : 1;
        const a = Math.min(1, c.x * 2), b = Math.max(0, c.x * 2 - 1);
        g.beginPath();
        g.moveTo(-r, -r);
        g.lineTo(-r + 2 * r * a, -r + 2 * r * a);
        if (b) {
          g.moveTo(r, -r);
          g.lineTo(r - 2 * r * b, -r + 2 * r * b);
        }
        g.stroke();
        g.restore();
      }
      if (c.s > 0.01) stones.push(i);
    }

    // Hint: dim everything but the reason
    const dimGoal = this.overlay ? 1 : 0;
    if (this.dim !== dimGoal) {
      this.dim = dimGoal ? Math.min(1, this.dim + dt * 5) : Math.max(0, this.dim - dt * 6);
      live = true;
    }
    for (const i of stones) this.drawStone(i, dt) && (live = true);
    if (this.dim > 0 && this.lastOverlay) {
      this.drawOverlay(this.lastOverlay);
      live ||= !reduced.matches;
    }
    if (this.beacon !== null) {
      const { x, y } = this.center(this.beacon);
      const now = reduced.matches ? 0.75 : (this.clock - this.beaconAt) % 2;
      let down = 0;
      for (let k = 0; k < this.beaconTaps; k++) {
        const since = now - 0.4 - k * 0.3;
        down = Math.max(down, 1 - Math.abs(since) / 0.13);
        const ph = since / 0.6;
        if (ph < 0 || ph > 1) continue;
        g.lineWidth = cell * 0.09;
        g.strokeStyle = alpha('#ffffff', 0.95 * (1 - ph));
        g.beginPath();
        g.arc(x, y, cell * (0.14 + 0.36 * ph), 0, 7);
        g.stroke();
      }
      this.drawFinger(x, y, cell * (1.12 - 0.12 * down), cell * 0.1 * (1 - down));
      live ||= !reduced.matches;
    }
    if (this.cursor !== null) {
      const { x, y } = this.center(this.cursor);
      g.lineWidth = Math.max(2, cell * 0.05);
      g.strokeStyle = '#ffffff';
      g.beginPath();
      g.roundRect(x - cell * 0.45, y - cell * 0.45, cell * 0.9, cell * 0.9, cell * 0.18);
      g.stroke();
    }
    if (this.particles.draw(g, dt)) live = true;
    if (live && !this.raf) this.raf = requestAnimationFrame((n) => this.frame(n));
  }

  /** A pointing hand with its fingertip on (x, y). */
  private drawFinger(x: number, y: number, size: number, lift: number): void {
    const g = this.g;
    g.save();
    g.translate(x + lift, y + lift);
    g.rotate(-0.35);
    g.scale(size / 100, size / 100);
    const hand = new Path2D();
    hand.roundRect(-11, -8, 22, 74, 11);
    hand.roundRect(-11, 34, 62, 50, 20);
    hand.roundRect(-30, 40, 40, 22, 11);
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#1d2b33';
    g.stroke(hand);
    g.fillStyle = '#ffffff';
    g.fill(hand);
    g.restore();
  }

  private drawStone(i: number, dt: number): boolean {
    const { g, theme: t, cell } = this;
    const c = this.cells[i];
    const f = this.look[this.puzzle!.regions[i]];
    const { x, y } = this.center(i);
    const sp = stoneSprite(t.shapes[f].d, t.shapes[f].detail, t.glaze[f], t, cell * 0.64);
    let lift = 0, live = false;
    if (c.hop !== null) {
      c.hop += dt;
      if (c.hop > 0) lift = Math.sin(Math.min(1, c.hop / 0.42) * Math.PI) * cell * 0.26;
      if (c.hop > 0.42) c.hop = null;
      live = true;
    }
    const dx = c.shake > 0 ? Math.sin(this.clock * 48) * cell * 0.07 * c.shake : 0;
    const s = sp.side * c.s;
    g.drawImage(sp.canvas, x + dx - s / 2, y - lift - s / 2 - cell * 0.02, s, s);
    if (c.hot > 0.05) {
      g.save();
      const k = (cell * 0.64 * c.s) / 100;
      g.translate(x + dx, y - cell * 0.02);
      g.scale(k, k);
      g.lineWidth = 9;
      g.strokeStyle = alpha(t.danger, c.hot);
      g.stroke(path(t.shapes[f].d));
      g.restore();
    }
    return live;
  }

  private drawOverlay(o: Overlay): void {
    const { g, theme: t, cell, px, dim } = this;
    const veil = new Path2D();
    veil.roundRect(0, 0, px, px, px * 0.045);
    for (const i of new Set([...o.focus, ...o.target])) {
      const { x, y } = this.center(i);
      veil.rect(x - cell / 2, y - cell / 2, cell, cell);
    }
    g.fillStyle = alpha(mix(t.bg, '#000000', 0.6), 0.68 * dim);
    g.fill(veil, 'evenodd');
    const pulse = reduced.matches ? 1 : 0.75 + 0.25 * Math.sin(this.clock * 5);
    const color = o.kind === 'wrong' ? t.danger : o.kind === 'place' ? t.accent : '#ffffff';
    for (const i of o.target) {
      const { x, y } = this.center(i);
      const h = cell * 0.43;
      g.globalAlpha = dim * pulse;
      g.lineWidth = cell * 0.07;
      g.strokeStyle = color;
      g.beginPath();
      g.roundRect(x - h, y - h, h * 2, h * 2, cell * 0.18);
      g.stroke();
      if (o.kind === 'cross') {
        const r = cell * 0.13;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x - r, y - r);
        g.lineTo(x + r, y + r);
        g.moveTo(x + r, y - r);
        g.lineTo(x - r, y + r);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
}

function isCross(l: CellLook): boolean {
  return l === 'cross' || l === 'auto' || l === 'locked';
}
