import { addDays, dailyNumber, dailyPuzzle, dateKey, liveStreak, weekday } from '../game/daily.ts';
import { generate } from '../game/generator.ts';
import { BAKED_LEVELS } from '../game/journey.ts';
import { nextLevel, type Difficulty } from '../game/progress.ts';
import type { Puzzle } from '../game/rules.ts';
import { BoardView } from '../render/board.ts';
import { shapeSvg } from '../render/stone.ts';
import type { App, Screen } from './app.ts';
import { button, dialog, h, icon, segmented, stars } from './dom.ts';
import { playDaily, playJourney, playZen, zenKey } from './game.ts';
import { clock, lang, t } from './i18n.ts';

export function topbar(app: App, title: string, ...right: (HTMLElement | false)[]): HTMLElement {
  return h('header', { class: 'topbar' }, button('round', '', () => app.home(), { icon: icon.back, aria: t.back }), h('h1', {}, title), ...right);
}

export function journeyScreen(app: App): Screen {
  const next = nextLevel(app.progress);
  const { theme } = app;
  const cell = (n: number) => {
    const s = app.progress.stars[n - 1];
    const f = (n * 5 + ((n / 9) | 0)) % 9;
    const state = s ? 'done' : n === next ? 'now' : 'locked';
    return h(
      'button',
      {
        type: 'button', class: `level ${state}`, disabled: state === 'locked',
        'aria-label': `${t.level(n)}${s ? `, ${t.starsOf(s)}` : state === 'locked' ? `, ${t.locked}` : ''}`,
        onclick: () => playJourney(app, n),
      },
      h('span', { class: 'level-stone', html: s ? shapeSvg(theme.shapes[f].d, theme.glaze[f], theme.shapes[f].detail) : '' }, h('b', {}, String(n))),
      s ? stars(s) : false,
    );
  };
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => cell(a + i));
  const last = next > BAKED_LEVELS ? next + 9 : BAKED_LEVELS;
  const first = Math.max(1, Math.min(next - 240, last - 299)); // far into the endless part, only draw what's near
  const el = h('main', { class: 'page' }, topbar(app, t.journey), h('div', { class: 'levels' }, ...range(first, last)));
  requestAnimationFrame(() => el.querySelector('.level.now')?.scrollIntoView({ block: 'center' }));
  return { el };
}

/** Small, still picture of a board. */
function preview(app: App): { canvas: HTMLCanvasElement; view: BoardView; show: (p: Puzzle) => void } {
  const canvas = h('canvas', { class: 'preview', 'aria-hidden': 'true' });
  const view = new BoardView(canvas, app.theme);
  view.bold = app.settings.bold;
  return { canvas, view, show: (p) => view.show(p) };
}

export function dailyScreen(app: App): Screen {
  const today = dateKey();
  const { done, unlocked, streak } = app.progress.daily;
  const now = done[today];
  const pv = preview(app);
  pv.show(dailyPuzzle(today));
  const alive = liveStreak(streak, today);
  const fmt = (key: string, o: Intl.DateTimeFormatOptions) =>
    new Date(`${key}T12:00:00`).toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', o);

  const open = async (key: string) => {
    if (app.pro.isPro || unlocked.includes(key) || done[key] || app.progress.sessions[`d:${key}`] || app.ads.kind === 'none') return playDaily(app, key);
    const d = dialog('', fmt(key, { day: 'numeric', month: 'long' }), [
      h('div', { class: 'actions' }, button('primary', t.unlockAd, async () => {
        d.close();
        if (!(await app.reward('archive'))) return;
        unlocked.push(key);
        app.saveProgress();
        playDaily(app, key);
      }, { icon: icon.ad })),
    ], { closeLabel: t.close });
  };

  // Five whole weeks, Monday first, ending with this one
  const start = addDays(today, -weekday(today) - 28);
  const days = Array.from({ length: 35 }, (_, i) => addDays(start, i));
  const el = h(
    'main',
    { class: 'page' },
    topbar(app, t.daily, alive > 0 && h('span', { class: 'streak', role: 'img', 'aria-label': t.streak(alive), html: icon.star }, String(alive))),
    h(
      'section',
      { class: 'feature' },
      pv.canvas,
      h(
        'div',
        {},
        h('h2', {}, fmt(today, { day: 'numeric', month: 'long' })),
        now ? h('p', { class: 'result' }, stars(now.stars), clock(now.ms)) : button('primary play', '', () => playDaily(app, today), { icon: icon.play, aria: t.play }),
      ),
    ),
    h('section', {},
      h('div', { class: 'calendar' }, ...days.map((key, i) => {
        const r = done[key];
        const f = (dailyNumber(key) * 4) % 9;
        return h('button', {
          type: 'button', class: `day ${r ? 'done' : ''} ${key === today ? 'now' : ''}`, disabled: key > today,
          'aria-label': `${fmt(key, { day: 'numeric', month: 'long' })}${r ? `, ${t.starsOf(r.stars)}` : ''}`,
          onclick: () => (key === today ? playDaily(app, key) : void open(key)),
        }, h('small', {}, i < 7 ? fmt(key, { weekday: 'short' }) : ''),
          h('span', { class: 'level-stone', html: r ? shapeSvg(app.theme.shapes[f].d, app.theme.glaze[f]) : '' }, !r && String(Number(key.slice(8)))));
      }))),
  );
  return { el, destroy: () => pv.view.destroy() };
}

const TIERS: Record<Difficulty, [number, number]> = { easy: [1, 1], medium: [2, 2], hard: [3, 4] };
export const zenPuzzle = (z: { size: number; difficulty: Difficulty; seed: number }): Puzzle =>
  generate({ size: z.size, seed: `zen:${z.size}:${z.difficulty}:${z.seed}`, minTier: TIERS[z.difficulty][0], maxTier: TIERS[z.difficulty][1] });

export function zenScreen(app: App): Screen {
  const z = app.progress.zen;
  const pv = preview(app);
  const resume = button('primary play', '', () => playZen(app), { icon: icon.play, aria: t.continue });
  const update = () => {
    pv.show(zenPuzzle(z));
    resume.hidden = !app.progress.sessions[zenKey(z)];
    app.saveProgress();
  };
  const fresh = () => {
    if (app.progress.sessions[zenKey(z)]) z.seed++;
    playZen(app);
  };
  const el = h(
    'main',
    { class: 'page zen' },
    topbar(app, t.zen),
    pv.canvas,
    segmented(t.size, [5, 6, 7, 8, 9].map((n) => ({ value: n, label: String(n) })), z.size, (n) => ((z.size = n), update())),
    segmented(t.difficulty, (['easy', 'medium', 'hard'] as const).map((d) => ({ value: d, label: t[d] })), z.difficulty, (d) => ((z.difficulty = d), update())),
    h('div', { class: 'actions' }, resume, button('primary', t.newPuzzle, fresh)),
  );
  update();
  return { el, destroy: () => pv.view.destroy() };
}
