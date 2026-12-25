import { WORDMARK } from './shapes.ts';
import { path, stoneSprite } from './stone.ts';
import { alpha, mix, type Theme } from './themes.ts';

interface Drifter { x: number; y: number; z: number; f: number; rot: number; vr: number; vx: number; vy: number }

const GLAZES = [0, 3, 1, 2, 4, 5, 3, 1, 2];

/** Title screen: ceramic wordmark you can play like an instrument, over slowly drifting forms. */
export class TitleView {
  private g: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private t = 0;
  private w = 0;
  private h = 0;
  private drift: Drifter[] = [];
  private letters = WORDMARK.map((_, i) => ({ y: 1, v: 0, wait: 0.12 + i * 0.09, x0: 0, x1: 0, landed: false }));
  private ro: ResizeObserver;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  theme: Theme;
  private canvas: HTMLCanvasElement;
  private anchor: HTMLElement;
  private onNote: (i: number) => void;

  /** `anchor` is an empty element that reserves room for the wordmark in the layout. */
  constructor(canvas: HTMLCanvasElement, anchor: HTMLElement, theme: Theme, onNote: (i: number) => void) {
    this.canvas = canvas;
    this.anchor = anchor;
    this.theme = theme;
    this.onNote = onNote;
    this.g = canvas.getContext('2d')!;
    this.drift = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random(), y: Math.random(), z: 0.35 + Math.random() * 0.65, f: i % 9, rot: Math.random() * 6.3,
      vr: (Math.random() - 0.5) * 0.18, vx: (Math.random() - 0.5) * 0.006, vy: -0.004 - Math.random() * 0.008,
    }));
    if (this.reduced) this.letters.forEach((l) => Object.assign(l, { y: 0, wait: 0, landed: true }));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.ro.observe(anchor);
    anchor.addEventListener('pointerdown', this.poke);
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.anchor.removeEventListener('pointerdown', this.poke);
  }

  private poke = (e: PointerEvent) => {
    const i = this.letters.findIndex((l) => e.clientX >= l.x0 && e.clientX < l.x1);
    if (i < 0) return;
    this.letters[i].v = -5.5;
    this.onNote(i);
  };

  private resize(): void {
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    if (this.reduced) requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = this.last ? Math.min(0.04, (now - this.last) / 1000) : 0.016;
    this.last = now;
    this.t += dt;
    const { g, theme: th, w, h } = this;
    const dpr = this.canvas.width / (w || 1);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    const unit = Math.min(130, Math.max(64, Math.min(w, h) * 0.15));
    for (const d of this.drift) {
      if (!this.reduced) {
        d.x += d.vx * dt;
        d.y += d.vy * dt * (0.5 + d.z);
        d.rot += d.vr * dt;
      }
      if (d.y < -0.15) [d.y, d.x] = [1.15, Math.random()];
      if (d.x < -0.15) d.x = 1.15;
      if (d.x > 1.15) d.x = -0.15;
      g.save();
      g.translate(d.x * w, d.y * h);
      g.rotate(d.rot);
      const k = (unit * d.z) / 100;
      g.scale(k, k);
      const p = path(th.shapes[d.f].d);
      g.fillStyle = alpha('#000000', 0.07 * d.z);
      g.translate(0, 7);
      g.fill(p);
      g.translate(0, -7);
      g.fillStyle = mix(th.bg, '#ffffff', 0.03 + 0.07 * d.z);
      g.fill(p);
      g.restore();
    }

    const a = this.anchor.getBoundingClientRect();
    const o = this.canvas.getBoundingClientRect();
    const total = WORDMARK.reduce((s, l) => s + l.w, 0) + 16 * (WORDMARK.length - 1);
    const k = Math.min(a.width / total, a.height / 150);
    let x = a.left - o.left + (a.width - total * k) / 2;
    const base = a.top - o.top + a.height / 2;
    WORDMARK.forEach((l, i) => {
      const s = this.letters[i];
      if (s.wait > 0) s.wait -= dt;
      else {
        // y is in letter heights: 1 = above, 0 = resting
        s.v += (-s.y * 170 - s.v * 11) * dt;
        s.y += s.v * dt;
        if (!s.landed && Math.abs(s.y) < 0.05) s.landed = true;
      }
      const cx = x + (l.w * k) / 2;
      s.x0 = x + o.left;
      s.x1 = x + o.left + (l.w + 16) * k;
      const visible = s.landed ? 1 : Math.max(0, 1 - Math.abs(s.y));
      const y = base + l.y * k + (s.landed ? s.y : -s.y) * 60 * k;
      const sp = stoneSprite(l.d, undefined, th.glaze[GLAZES[i]], th, 100 * k * dpr);
      const side = sp.side / dpr;
      g.save();
      g.globalAlpha = visible;
      g.translate(cx, y);
      if (s.landed) g.rotate(s.y * (i % 2 ? 0.25 : -0.25) + (i % 2 ? 0.05 : -0.05));
      g.drawImage(sp.canvas, -side / 2, -side / 2, side, side);
      g.restore();
      x += (l.w + 16) * k;
    });
    if (!this.reduced || this.letters.some((s) => Math.abs(s.y) > 0.01 || Math.abs(s.v) > 0.01)) this.raf = requestAnimationFrame(this.frame);
  };
}
