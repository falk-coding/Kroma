import { alpha, mix, type Theme } from './themes.ts';

const paths = new Map<string, Path2D>();
export function path(d: string): Path2D {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}

export interface StoneSprite {
  canvas: HTMLCanvasElement;
  /** Sprite side in device pixels. The form is centred. */
  side: number;
}

const cache = new Map<string, StoneSprite>();

/** A glazed ceramic tile, rendered once per form, colour and size. `px` is the form's side in device pixels. */
export function stoneSprite(d: string, detail: string | undefined, color: string, t: Theme, px: number): StoneSprite {
  px = Math.max(8, Math.round(px));
  const key = `${d.length}${d.slice(0, 40)}|${color}|${t.id}|${px}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 160) cache.clear();

  const side = Math.ceil(px * 1.5);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const g = canvas.getContext('2d')!;
  const p = path(d);
  const k = px / 100;
  const depth = 7;
  const at = (dy: number, scale = 1) => g.setTransform(k * scale, 0, 0, k * scale, side / 2, side / 2 + dy * k);

  // Contact shadow
  at(depth + 3, 1.12);
  g.shadowColor = alpha(t.dark ? '#000000' : mix(t.ink, color, 0.3), t.dark ? 0.55 : 0.4);
  g.shadowBlur = px * 0.09;
  g.shadowOffsetY = px * 0.035;
  g.fillStyle = mix(color, t.ink, 0.5);
  g.fill(p);
  g.shadowColor = 'transparent';

  // Thick unglazed rim, so the stone stands out on its own colour
  g.lineJoin = 'round';
  g.lineWidth = 17;
  g.strokeStyle = g.fillStyle = t.dark ? '#cfc4ad' : '#d8c9a5';
  at(depth);
  g.stroke(p);
  g.fill(p);
  g.strokeStyle = '#fff9ea';
  at(0);
  g.stroke(p);

  // Glazed side
  g.fillStyle = mix(color, t.dark ? '#0c1216' : '#241c1c', 0.42);
  for (let y = 3; y > 0; y -= Math.max(0.5, 0.8 / k)) {
    at(y);
    g.fill(p);
  }

  // Face
  at(0);
  if (t.gloss) {
    const grad = g.createLinearGradient(0, -50, 0, 50);
    grad.addColorStop(0, mix(color, '#ffffff', 0.2 * t.gloss));
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, mix(color, '#000000', 0.1 * t.gloss));
    g.fillStyle = grad;
  } else g.fillStyle = color;
  g.fill(p);

  g.save();
  g.clip(p);
  if (t.gloss) {
    // Where the glaze pools: a lighter rim on top, a soft window reflection
    g.lineWidth = 7;
    g.strokeStyle = alpha('#ffffff', 0.34 * t.gloss);
    at(3.2);
    g.stroke(p);
    at(0);
    g.lineWidth = 3;
    g.strokeStyle = alpha('#000000', 0.12);
    g.stroke(p);
    const shine = g.createRadialGradient(-16, -24, 0, -16, -24, 38);
    shine.addColorStop(0, alpha('#ffffff', 0.42 * t.gloss));
    shine.addColorStop(1, alpha('#ffffff', 0));
    g.fillStyle = shine;
    g.fillRect(-50, -50, 100, 100);
  } else {
    // Linocut: carved strokes
    g.strokeStyle = alpha(t.panel, 0.5);
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(8 + i * 8, 48 - i * 3);
      g.lineTo(26 + i * 8, 22 - i * 5);
      g.stroke();
    }
  }
  if (detail) {
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    g.strokeStyle = alpha('#ffffff', 0.35);
    at(1.6);
    g.stroke(path(detail));
    at(0);
    g.strokeStyle = mix(color, '#1a1414', 0.42);
    g.stroke(path(detail));
  }
  g.restore();

  const sprite = { canvas, side };
  cache.set(key, sprite);
  return sprite;
}

/** Inline SVG version for menus. */
export function shapeSvg(d: string, fill: string, detail?: string): string {
  const line = detail ? `<path d="${detail}" fill="none" stroke="#0005" stroke-width="4" stroke-linecap="round"/>` : '';
  const rim = (c: string, y: number) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="16" stroke-linejoin="round" transform="translate(0 ${y})"/>`;
  return `<svg viewBox="-60 -60 120 126" aria-hidden="true">${rim('#d3c39e', 7)}${rim('#fff9ea', 0)}<path d="${d}" fill="${fill}"/>${line}</svg>`;
}
