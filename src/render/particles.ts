import { path } from './stone.ts';

interface P {
  x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; life: number; max: number; color: string; d: string;
}

/** Small pieces of the same forms, floating up and fading out. */
export class Particles {
  private list: P[] = [];

  burst(x: number, y: number, unit: number, color: string, d: string, count: number, power = 1): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = unit * (0.6 + Math.random() * 2) * power;
      const max = 0.7 + Math.random() * 0.7;
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - unit * 0.9 * power, rot: a, vr: (Math.random() - 0.5) * 6,
        size: unit * (0.07 + Math.random() * 0.11), life: max, max, color, d,
      });
    }
  }

  clear(): void {
    this.list = [];
  }

  /** Returns true while something is still moving. */
  draw(g: CanvasRenderingContext2D, dt: number): boolean {
    this.list = this.list.filter((p) => (p.life -= dt) > 0);
    for (const p of this.list) {
      const drag = Math.exp(-2.6 * dt);
      p.vx *= drag;
      p.vy = p.vy * drag - p.size * 1.4 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      const k = (p.size / 50) * Math.min(1, (p.life / p.max) * 1.8);
      g.scale(k, k);
      g.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      g.fillStyle = p.color;
      g.fill(path(p.d));
      g.restore();
    }
    return this.list.length > 0;
  }
}
