import { BOTANY, GEOMETRY, type Shape } from './shapes.ts';

export type ThemeId = 'keramik' | 'skiffer' | 'pastell' | 'botanisk' | 'lino' | 'midvinter';
export type Unlock = { by: 'free' } | { by: 'levels' | 'streak'; n: number };

export interface Theme {
  id: ThemeId;
  dark: boolean;
  shapes: Shape[];
  unlock: Unlock;
  bg: string;
  /** Raised surfaces: tray, sheets, buttons. */
  panel: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  danger: string;
  /** Glaze per form. */
  glaze: string[];
  /** Share of glaze mixed into the panel colour for the fields. */
  tint: number;
  /** 0 = flat print, 1 = thick glossy glaze. */
  gloss: number;
}

export const THEMES: Theme[] = [
  {
    id: 'keramik', dark: false, shapes: GEOMETRY, unlock: { by: 'free' },
    bg: '#e4e2d8', panel: '#f3f1e9', ink: '#1f3038', muted: '#5c6a6c', accent: '#27568c', onAccent: '#ffffff', danger: '#b83a2a',
    glaze: ['#2f66a8', '#d99a1c', '#4b8a4c', '#c2503c', '#7d4b86', '#2f9a98', '#de7f92', '#85603f', '#72828f'],
    tint: 0.36, gloss: 1,
  },
  {
    id: 'skiffer', dark: true, shapes: GEOMETRY, unlock: { by: 'free' },
    bg: '#1d2529', panel: '#2a3439', ink: '#e8ebe6', muted: '#9fadb0', accent: '#8fc1df', onAccent: '#13222b', danger: '#f08a72',
    glaze: ['#6ea6e0', '#ecbb4e', '#7fbf78', '#e77a60', '#b58ad0', '#58c4bf', '#f0a3b4', '#c59a72', '#a9b8c4'],
    tint: 0.3, gloss: 0.8,
  },
  {
    id: 'pastell', dark: false, shapes: GEOMETRY, unlock: { by: 'levels', n: 10 },
    bg: '#e6e4ef', panel: '#f8f7fc', ink: '#352f4d', muted: '#6c6685', accent: '#5b4a9e', onAccent: '#ffffff', danger: '#c03a5b',
    glaze: ['#7196dc', '#e9b64f', '#6fb98a', '#ee8a78', '#a583d6', '#5fbccb', '#ea8fc0', '#b8936f', '#8f94ad'],
    tint: 0.4, gloss: 0.6,
  },
  {
    id: 'botanisk', dark: false, shapes: BOTANY, unlock: { by: 'levels', n: 25 },
    bg: '#d9e1d0', panel: '#eff3e6', ink: '#1f3426', muted: '#566a57', accent: '#2c6540', onAccent: '#ffffff', danger: '#b23c2c',
    glaze: ['#3f8a4a', '#d9689a', '#bd4630', '#1f6f63', '#e09a25', '#8f6236', '#98b02f', '#4c7fb3', '#76589c'],
    tint: 0.36, gloss: 0.8,
  },
  {
    id: 'lino', dark: false, shapes: GEOMETRY, unlock: { by: 'levels', n: 60 },
    bg: '#efd9c9', panel: '#fbf0e4', ink: '#26202b', muted: '#6d5c62', accent: '#26202b', onAccent: '#fbf0e4', danger: '#c22f2f',
    glaze: ['#1d4fa3', '#f0a800', '#0f7f5c', '#e2492f', '#5b2a86', '#1aa0b8', '#ef7ba4', '#7a4a21', '#55606b'],
    tint: 0.42, gloss: 0,
  },
  {
    id: 'midvinter', dark: true, shapes: BOTANY, unlock: { by: 'streak', n: 7 },
    bg: '#161b38', panel: '#232a50', ink: '#eef0fb', muted: '#a7aed4', accent: '#a9e3cf', onAccent: '#12233a', danger: '#ff9382',
    glaze: ['#7fdcb3', '#f39ac7', '#f58b74', '#4fb6c9', '#f5c869', '#c9a184', '#c6df7a', '#83aef5', '#c09bf0'],
    tint: 0.27, gloss: 0.7,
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

export const fieldColor = (t: Theme, i: number) => mix(t.panel, t.glaze[i], t.tint);

/** Expose the theme to CSS. */
export function applyTheme(t: Theme): void {
  const s = document.documentElement.style;
  const line = mix(t.panel, t.ink, 0.16);
  for (const [k, v] of Object.entries({
    bg: t.bg, panel: t.panel, ink: t.ink, muted: t.muted, accent: t.accent, 'on-accent': t.onAccent, danger: t.danger, line,
    sunken: mix(t.panel, t.dark ? '#000000' : t.ink, t.dark ? 0.22 : 0.07),
    edge: mix(t.panel, t.dark ? '#000000' : t.ink, t.dark ? 0.4 : 0.22),
    'accent-edge': mix(t.accent, '#000000', 0.32),
    raised: t.dark ? mix(t.panel, t.ink, 0.2) : t.panel,
    gold: t.glaze[t.shapes === BOTANY ? 4 : 1],
  })) s.setProperty(`--${k}`, v);
  s.colorScheme = t.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg);
}
