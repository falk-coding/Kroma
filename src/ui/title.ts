import { dateKey, liveStreak } from '../game/daily.ts';
import { nextLevel } from '../game/progress.ts';
import { TitleView } from '../render/title.ts';
import type { App, Screen } from './app.ts';
import { button, h, icon } from './dom.ts';
import { playJourney } from './game.ts';
import { t } from './i18n.ts';
import { dailyScreen, journeyScreen, zenScreen } from './modes.ts';
import { proDialog, settingsDialog, statsDialog, themesDialog } from './sheets.ts';

export function titleScreen(app: App): Screen {
  const canvas = h('canvas', { class: 'title-canvas', 'aria-hidden': 'true' });
  const mark = h('div', { class: 'wordmark', 'aria-hidden': 'true' });
  const p = app.progress;
  const today = dateKey();
  const next = nextLevel(p);
  const streak = liveStreak(p.daily.streak, today);
  const doneToday = !!p.daily.done[today];

  const el = h(
    'main',
    { class: 'title' },
    canvas,
    h('h1', { class: 'sr' }, 'Kroma'),
    h('div', { class: 'title-top' }, mark, h('p', { class: 'tagline' }, t.tagline)),
    h(
      'nav',
      { class: 'title-menu' },
      h(
        'div',
        { class: 'split' },
        button('primary big', next === 1 ? t.play : t.continue, () => playJourney(app, next), { sub: next === 1 ? undefined : t.level(next) }),
        next > 1 && button('primary big square', '', () => app.go(() => journeyScreen(app)), { icon: icon.map, aria: t.journey }),
      ),
      h(
        'div',
        { class: 'pair' },
        button('tall', t.daily, () => app.go(() => dailyScreen(app)), { sub: streak ? t.streak(streak) : doneToday ? t.dailyDone : t.dailyWaiting }),
        button('tall', t.zen, () => app.go(() => zenScreen(app)), { sub: t.zenLine }),
      ),
      h(
        'div',
        { class: 'title-links' },
        button('quiet', t.themes, () => themesDialog(app), { icon: icon.themes }),
        button('quiet', t.stats, () => statsDialog(app), { icon: icon.stats }),
        button('quiet', t.settings, () => settingsDialog(app), { icon: icon.settings }),
      ),
      app.pro.canBuy && button('quiet pro-link', app.ads.kind === 'ads' ? t.proButton : t.pro, () => proDialog(app)),
    ),
  );
  let view: TitleView | null = null;
  requestAnimationFrame(() => {
    if (el.isConnected) view = new TitleView(canvas, mark, app.theme, (i) => app.sound.letter(i));
  });
  return {
    el,
    destroy: () => view?.destroy(),
    refresh: () => view && (view.theme = app.theme),
  };
}
