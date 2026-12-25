import { BOTANY, GEOMETRY, type Shape } from './shapes.ts';

export type ThemeId = 'keramik' | 'skiffer' | 'pastell' | 'botanisk' | 'lino' | 'midvinter';
export type Unlock = { by: 'free' } | { by: 'levels' | 'streak'; n: number };

export interface Theme {
  id: ThemeId;
  dark: boolean;
  shapes: Shape[];
  unlock: Unlock;
  bg: string;
  /** Text and icons straight on the background. */
  fg: string;
  /** Raised surfaces: sheets, buttons. `ink` is the text on them. */
  panel: string;
  ink: string;
  accent: string;
  onAccent: string;
  danger: string;
  /** Glaze per form. The tenth is only used on 10×10 boards. */
  glaze: string[];
  /** Share of glaze mixed into the panel colour for the fields. */
  tint: number;
  /** 0 = flat print, 1 = thick glossy glaze. */
  gloss: number;
}

export const THEMES: Theme[] = [
  {
    id: 'keramik', dark: false, shapes: GEOMETRY, unlock: { by: 'free' },
    bg: '#2b7a86', fg: '#fff4d6', panel: '#fff4d6', ink: '#173b45', accent: '#ffbf33', onAccent: '#452b00', danger: '#b83a2a',
    glaze: ['#2f66a8', '#d99a1c', '#4b8a4c', '#c2503c', '#7d4b86', '#2f9a98', '#de7f92', '#85603f', '#72828f', '#7fe0d8'],
    tint: 0.84, gloss: 1,
  },
  {
    id: 'skiffer', dark: true, shapes: GEOMETRY, unlock: { by: 'free' },
    bg: '#1c2429', fg: '#f1efe4', panel: '#323f46', ink: '#f1efe4', accent: '#ffbf47', onAccent: '#3b2600', danger: '#f08a72',
    glaze: ['#6ea6e0', '#ecbb4e', '#7fbf78', '#e77a60', '#b58ad0', '#58c4bf', '#f0a3b4', '#c59a72', '#a9b8c4', '#5b57e0'],
    tint: 0.84, gloss: 0.8,
  },
  {
    id: 'pastell', dark: false, shapes: GEOMETRY, unlock: { by: 'levels', n: 10 },
    bg: '#b7a4ee', fg: '#2b1f55', panel: '#fffaff', ink: '#2b1f55', accent: '#ff86b5', onAccent: '#470a26', danger: '#c03a5b',
    glaze: ['#7196dc', '#e9b64f', '#6fb98a', '#ee8a78', '#a583d6', '#5fbccb', '#ea8fc0', '#b8936f', '#8f94ad', '#7a2a4a'],
    tint: 0.84, gloss: 0.6,
  },
  {
    id: 'botanisk', dark: false, shapes: BOTANY, unlock: { by: 'levels', n: 25 },
    bg: '#2c6a46', fg: '#f8f8dc', panel: '#f8f8dc', ink: '#1a3a26', accent: '#ffa04d', onAccent: '#472000', danger: '#b23c2c',
    glaze: ['#3f8a4a', '#d9689a', '#bd4630', '#1f6f63', '#e09a25', '#8f6236', '#98b02f', '#4c7fb3', '#76589c', '#2c3590'],
    tint: 0.84, gloss: 0.8,
  },
  {
    id: 'lino', dark: false, shapes: GEOMETRY, unlock: { by: 'levels', n: 60 },
    bg: '#df5138', fg: '#fff0dc', panel: '#fff0dc', ink: '#241b2b', accent: '#ffcf4a', onAccent: '#3b2600', danger: '#c22f2f',
    glaze: ['#1d4fa3', '#f0a800', '#0f7f5c', '#e2492f', '#5b2a86', '#1aa0b8', '#ef7ba4', '#7a4a21', '#55606b', '#b04fe8'],
    tint: 0.84, gloss: 0,
  },
  {
    id: 'midvinter', dark: true, shapes: BOTANY, unlock: { by: 'streak', n: 7 },
    bg: '#1b2356', fg: '#eef1ff', panel: '#303b80', ink: '#eef1ff', accent: '#a4efd0', onAccent: '#0d3a2c', danger: '#ff9382',
    glaze: ['#7fdcb3', '#f39ac7', '#f58b74', '#4fb6c9', '#f5c869', '#c9a184', '#c6df7a', '#83aef5', '#c09bf0', '#6a3fd8'],
    tint: 0.84, gloss: 0.7,
  },
];

export const themeById = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

export function isUnlocked(t: Theme, p: { levels: number; bestStreak: number; pro: boolean }): boolean {
  if (p.pro || t.unlock.by === 'free') return true;
  return (t.unlock.by === 'levels' ? p.levels : p.bestStreak) >= t.unlock.n;
}

/** Mix two #rrggbb colours. t = 0 gives a, 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t) << s;
  return '#' + out.toString(16).padStart(6, '0');
}

export function alpha(hex: string, a: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
}

/** Dark enough to need light marks. */
export const isDeep = (hex: string) =>
  0.3 * parseInt(hex.slice(1, 3), 16) + 0.59 * parseInt(hex.slice(3, 5), 16) + 0.11 * parseInt(hex.slice(5, 7), 16) < 100;
export const fieldColor = (t: Theme, i: number) => mix(t.dark ? '#20262b' : '#fff8ea', t.glaze[i], t.tint);

/** Expose the theme to CSS. */
export function applyTheme(t: Theme): void {
  const s = document.documentElement.style;
  for (const [k, v] of Object.entries({
    bg: t.bg, fg: t.fg, panel: t.panel, ink: t.ink, accent: t.accent, 'on-accent': t.onAccent, danger: t.danger,
    'bg-deep': mix(t.bg, '#000000', 0.28),
    soft: mix(t.panel, t.ink, 0.14),
    edge: mix(t.panel, '#000000', t.dark ? 0.45 : 0.3),
    'accent-edge': mix(t.accent, '#401800', 0.4),
    raised: t.dark ? mix(t.panel, t.ink, 0.28) : t.panel,
    star: t.dark ? t.glaze[1] : '#ffc93d',
  })) s.setProperty(`--${k}`, v);
  s.colorScheme = t.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg);
}
