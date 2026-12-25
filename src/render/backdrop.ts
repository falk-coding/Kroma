import { alpha, mix, type Theme } from './themes.ts';

interface Mote { x: number; y: number; z: number; p: number; vx: number; hue: number }

/** The living background behind every screen. Calm, cheap (30 fps) and still when motion is reduced. */
export class Backdrop {
  readonly canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private motes: Mote[] = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 6.3, vx: Math.random() - 0.5, hue: Math.floor(Math.random() * 10),
  }));
  private theme: Theme | null = null;
  private raf = 0;
  private last = 0;
  private t = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    this.canvas.className = 'backdrop';
    this.canvas.setAttribute('aria-hidden', 'true');
    addEventListener('resize', () => this.show(this.theme));
  }

  show(theme: Theme | null): void {
    if (!theme) return;
    this.theme = theme;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(innerWidth * dpr);
    this.canvas.height = Math.round(innerHeight * dpr);
    cancelAnimationFrame(this.raf);
    this.draw(theme, 0);
    if (theme.scene !== 'plain' && !this.reduced.matches) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (now - this.last < 32) return;
    const dt = Math.min(0.06, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.draw(this.theme!, dt);
  };

  private draw(th: Theme, dt: number): void {
    const { g, t } = this;
    const { width: w, height: h } = this.canvas;
    const u = Math.min(w, h * 0.7) / 400; // one CSS pixel on a phone
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, th.bg);
    sky.addColorStop(0.15, th.bg);
    sky.addColorStop(1, th.bg2);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    const dot = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
    };
    const glow = (x: number, y: number, r: number, color: string, a: number) => {
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, alpha(color, a));
      s.addColorStop(1, alpha(color, 0));
      g.fillStyle = s;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    const hill = (y: number, height: number, waves: number, shift: number, color: string) => {
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * w, h * y - Math.sin((i / 40) * waves + shift) * h * height);
      g.lineTo(w, h);
      g.fillStyle = color;
      g.fill();
    };
    /** Move a mote and wrap it around the edges. */
    const drift = (m: Mote, vx: number, vy: number) => {
      m.x = (m.x + vx * dt + 1.1) % 1.1;
      m.y = (m.y + vy * dt + 1.1) % 1.1;
      return [(m.x - 0.05) * w, (m.y - 0.05) * h] as const;
    };

    switch (th.scene) {
      case 'snow':
        hill(0.93, 0.025, 5, 0.6, mix(th.bg2, '#ffffff', 0.14));
        hill(0.97, 0.02, 7, 2.4, mix(th.bg2, '#ffffff', 0.24));
        for (const m of this.motes) {
          const [x, y] = drift(m, Math.sin(t * 0.6 + m.p) * 0.012, 0.018 + m.z * 0.035);
          g.fillStyle = alpha('#ffffff', 0.18 + m.z * 0.4);
          dot(x, y, (1.2 + m.z * 2.6) * u);
          g.fill();
        }
        break;
      case 'bubbles':
        for (let i = 0; i < 4; i++) {
          const x = w * (0.1 + i * 0.27 + Math.sin(t * 0.15 + i * 2) * 0.04);
          const ray = g.createLinearGradient(0, 0, 0, h * 0.75);
          ray.addColorStop(0, alpha('#ffffff', 0.1));
          ray.addColorStop(1, alpha('#ffffff', 0));
          g.fillStyle = ray;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + w * 0.09, 0);
          g.lineTo(x - w * 0.02, h * 0.75);
          g.lineTo(x - w * 0.26, h * 0.75);
          g.fill();
        }
        hill(0.96, 0.018, 6, 1, mix(th.bg2, '#e8c98a', 0.22));
        for (const m of this.motes.slice(0, 32)) {
          const [x, y] = drift(m, Math.sin(t + m.p) * 0.012, -0.02 - m.z * 0.045);
          const r = (2 + m.z * m.z * 11) * u;
          g.lineWidth = 1.4 * u;
          g.strokeStyle = alpha('#ffffff', 0.3);
          g.fillStyle = alpha('#ffffff', 0.06);
          dot(x, y, r);
          g.fill();
          g.stroke();
          g.fillStyle = alpha('#ffffff', 0.45);
          dot(x - r * 0.35, y - r * 0.38, r * 0.2);
          g.fill();
        }
        break;
      case 'embers':
        glow(w * 0.25, h * 1.02, h * 0.32, '#ff7a1c', 0.4 + Math.sin(t * 0.7) * 0.07);
        glow(w * 0.8, h * 1.04, h * 0.36, '#ff4a1c', 0.4 + Math.sin(t * 0.5 + 2) * 0.07);
        hill(0.96, 0.02, 9, t * 0.12, '#d9481a');
        hill(0.98, 0.014, 7, 2 - t * 0.17, '#ff8a2a');
        for (const m of this.motes) {
          const [x, y] = drift(m, Math.sin(t * 1.4 + m.p) * 0.02, -0.03 - m.z * 0.06);
          const a = Math.max(0, m.y - 0.1) * (0.5 + 0.5 * Math.sin(t * 3 + m.p * 5) ** 2);
          g.fillStyle = alpha(m.hue % 2 ? '#ffb04a' : '#ff6a2a', Math.min(0.85, a));
          dot(x, y, (0.9 + m.z * 1.9) * u);
          g.fill();
        }
        break;
      case 'stars':
        glow(w * 0.15, h * 0.3, h * 0.38, '#7a3fe0', 0.3);
        glow(w * 0.95, h * 0.62, h * 0.4, '#d8408f', 0.24);
        glow(w * 0.3, h * 0.95, h * 0.3, '#2f7fe0', 0.24);
        for (const m of this.motes) {
          const [x, y] = drift(m, 0.0012, 0);
          g.fillStyle = alpha(m.hue === 1 ? '#ffd9a0' : m.hue === 2 ? '#a9d4ff' : '#ffffff', 0.25 + 0.65 * Math.sin(t * (0.4 + m.z) + m.p) ** 2);
          dot(x, y, (0.6 + m.z * m.z * 1.7) * u);
          g.fill();
        }
        {
          // A shooting star now and then
          const phase = (t % 11) / 0.9;
          if (t > 3 && phase < 1) {
            const n = Math.floor(t / 11), x = w * (0.2 + ((n * 0.37) % 0.6) + phase * 0.4), y = h * (0.08 + ((n * 0.23) % 0.3) + phase * 0.14);
            const tail = g.createLinearGradient(x, y, x - 90 * u, y - 55 * u);
            tail.addColorStop(0, alpha('#ffffff', 0.9 * (1 - phase)));
            tail.addColorStop(1, alpha('#ffffff', 0));
            g.strokeStyle = tail;
            g.lineWidth = 2 * u;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x - 90 * u, y - 55 * u);
            g.stroke();
          }
        }
        break;
      case 'sprinkles':
        g.lineCap = 'round';
        for (const m of this.motes.slice(0, 44)) {
          const [x, y] = drift(m, m.vx * 0.006, 0.008 + m.z * 0.014);
          const a = m.p + t * m.vx * 0.5, r = (4 + m.z * 4) * u;
          g.strokeStyle = alpha(mix(th.glaze[m.hue % 9], '#ffffff', 0.25), 0.55);
          g.lineWidth = (3 + m.z * 2) * u;
          g.beginPath();
          g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
          g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          g.stroke();
        }
        break;
    }
  }
}
