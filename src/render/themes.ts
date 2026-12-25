import { BOTANY, CANDY, CHRISTMAS, FIRE, GEOMETRY, SEA, SPACE, type Shape } from './shapes.ts';

export type ThemeId = 'keramik' | 'skiffer' | 'jul' | 'hav' | 'botanisk' | 'lava' | 'godis' | 'galax';
/** What lives in the background. */
export type Scene = 'plain' | 'snow' | 'bubbles' | 'embers' | 'stars' | 'sprinkles';
export type Unlock = { by: 'free' } | { by: 'levels' | 'streak'; n: number };

export interface Theme {
  id: ThemeId;
  dark: boolean;
  shapes: Shape[];
  unlock: Unlock;
  scene: Scene;
  /** Top of the background. */
  bg: string;
  /** Bottom of the background. */
  bg2: string;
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
    id: 'keramik', dark: false, shapes: GEOMETRY, unlock: { by: 'free' }, scene: 'plain',
    bg: '#2b7a86', bg2: '#236a78', fg: '#fff4d6', panel: '#fff4d6', ink: '#173b45', accent: '#ffbf33', onAccent: '#452b00', danger: '#b83a2a',
    glaze: ['#2f66a8', '#d99a1c', '#4b8a4c', '#c2503c', '#7d4b86', '#2f9a98', '#de7f92', '#85603f', '#72828f', '#7fe0d8'],
    tint: 0.84, gloss: 1,
  },
  {
    id: 'skiffer', dark: true, shapes: GEOMETRY, unlock: { by: 'free' }, scene: 'plain',
    bg: '#1c2429', bg2: '#171d21', fg: '#f1efe4', panel: '#323f46', ink: '#f1efe4', accent: '#ffbf47', onAccent: '#3b2600', danger: '#f08a72',
    glaze: ['#6ea6e0', '#ecbb4e', '#7fbf78', '#e77a60', '#b58ad0', '#58c4bf', '#f0a3b4', '#c59a72', '#a9b8c4', '#5b57e0'],
    tint: 0.84, gloss: 0.8,
  },
  {
    id: 'jul', dark: false, shapes: CHRISTMAS, unlock: { by: 'free' }, scene: 'snow',
    bg: '#96202f', bg2: '#6a1426', fg: '#fff3df', panel: '#fff3df', ink: '#4c121c', accent: '#ffc640', onAccent: '#4a2a00', danger: '#b3202c',
    glaze: ['#1f7a4d', '#e3a51e', '#c5303a', '#2f6fb5', '#e07f36', '#7c4a9c', '#7cc7e8', '#8b5a33', '#ea90ac', '#56646f'],
    tint: 0.84, gloss: 1,
  },
  {
    id: 'hav', dark: false, shapes: SEA, unlock: { by: 'levels', n: 10 }, scene: 'bubbles',
    bg: '#1273a3', bg2: '#0a3a6b', fg: '#eafaff', panel: '#ecfbff', ink: '#0b3a55', accent: '#ffd04a', onAccent: '#4a3000', danger: '#c8402f',
    glaze: ['#ee8130', '#d2453f', '#ee92b4', '#8a5cc0', '#3a6cc2', '#efc02f', '#4a9c4e', '#66788a', '#23aea6', '#b4e6f4'],
    tint: 0.84, gloss: 1,
  },
  {
    id: 'botanisk', dark: false, shapes: BOTANY, unlock: { by: 'levels', n: 25 }, scene: 'plain',
    bg: '#2c6a46', bg2: '#22583a', fg: '#f8f8dc', panel: '#f8f8dc', ink: '#1a3a26', accent: '#ffa04d', onAccent: '#472000', danger: '#b23c2c',
    glaze: ['#3f8a4a', '#d9689a', '#bd4630', '#1f6f63', '#e09a25', '#8f6236', '#98b02f', '#4c7fb3', '#76589c', '#2c3590'],
    tint: 0.84, gloss: 0.8,
  },
  {
    id: 'lava', dark: true, shapes: FIRE, unlock: { by: 'levels', n: 40 }, scene: 'embers',
    bg: '#2a1217', bg2: '#7c2611', fg: '#ffeeda', panel: '#57282a', ink: '#ffeeda', accent: '#ff9a2e', onAccent: '#3a1400', danger: '#ff8a72',
    glaze: ['#f4752e', '#a88672', '#4fc0d0', '#7fbf5e', '#a9bddc', '#a07ae0', '#f09fb8', '#f2cb4c', '#d8393f', '#3f62d8'],
    tint: 0.84, gloss: 0.9,
  },
  {
    id: 'godis', dark: false, shapes: CANDY, unlock: { by: 'levels', n: 60 }, scene: 'sprinkles',
    bg: '#ff9fc4', bg2: '#ffc3a6', fg: '#5a1238', panel: '#fffafc', ink: '#5a1238', accent: '#8a4df0', onAccent: '#ffffff', danger: '#c4274a',
    glaze: ['#f58a44', '#f2c14e', '#a56a3e', '#a27be0', '#43b0e4', '#ee5a9a', '#d8343f', '#4dbb86', '#a3d048', '#4a4f9c'],
    tint: 0.84, gloss: 1,
  },
  {
    id: 'galax', dark: true, shapes: SPACE, unlock: { by: 'streak', n: 7 }, scene: 'stars',
    bg: '#130e36', bg2: '#3d1663', fg: '#f0ecff', panel: '#392b74', ink: '#f0ecff', accent: '#7df0d8', onAccent: '#083a33', danger: '#ff8f86',
    glaze: ['#b06c4c', '#ee5f5f', '#f6dc5e', '#a9b4cf', '#5fce86', '#42bccb', '#f39a3c', '#5d8ff0', '#b185ee', '#f58fc4'],
    tint: 0.84, gloss: 0.9,
  },
];

/** Themes that were replaced before release, and what took their place. */
const REPLACED: Record<string, ThemeId> = { pastell: 'godis', lino: 'lava', midvinter: 'jul' };
export const themeById = (id: string): Theme => THEMES.find((t) => t.id === (REPLACED[id] ?? id)) ?? THEMES[0];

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
    'on-danger': t.dark ? '#2e0d08' : '#ffffff',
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
