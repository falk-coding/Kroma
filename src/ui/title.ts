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
  const done = !!p.daily.done[today];
  const { settings } = app;

  const audible = () => settings.sound || settings.music;
  const soundBtn = button('round', '', () => {
    settings.sound = settings.music = !audible();
    app.applySettings();
    app.sound.unlock();
    app.sound.ui();
  }, { icon: ' ', aria: t.sound });
  const drawSound = () => {
    soundBtn.querySelector('.ico')!.innerHTML = audible() ? icon.sound : icon.mute;
    soundBtn.setAttribute('aria-pressed', String(audible()));
  };
  drawSound();

  const daily = button('tile', t.daily, () => app.go(() => dailyScreen(app)), { icon: ' ', aria: streak ? `${t.daily}, ${t.streak(streak)}` : t.daily });
  daily.querySelector('.ico')!.replaceWith(h('span', { class: 'cal' }, String(Number(today.slice(8)))));
  if (done) daily.append(h('span', { class: 'badge', html: icon.check }));
  else if (streak) daily.append(h('span', { class: 'badge' }, String(streak)));

  const el = h(
    'main',
    { class: 'title' },
    canvas,
    h('h1', { class: 'sr' }, 'piqi-niqi'),
    mark,
    h(
      'nav',
      { class: 'title-menu' },
      button('primary play', next === 1 ? t.play : String(next), () => playJourney(app, next), { icon: icon.play, aria: next === 1 ? t.play : `${t.continue}, ${t.level(next)}` }),
      h('div', { class: 'tiles' },
        button('tile', t.journey, () => app.go(() => journeyScreen(app)), { icon: icon.map }),
        daily,
        button('tile', t.zen, () => app.go(() => zenScreen(app)), { icon: icon.zen })),
      h('div', { class: 'rounds' },
        button('round', '', () => themesDialog(app), { icon: icon.themes, aria: t.themes }),
        button('round', '', () => statsDialog(app), { icon: icon.stats, aria: t.stats }),
        soundBtn,
        button('round', '', () => settingsDialog(app), { icon: icon.settings, aria: t.settings }),
        app.pro.canBuy && button('round gold', '', () => proDialog(app), { icon: icon.crown, aria: t.pro })),
    ),
  );
  let view: TitleView | null = null;
  requestAnimationFrame(() => {
    if (el.isConnected) view = new TitleView(canvas, mark, app.theme, (i) => {
      app.sound.unlock();
      app.sound.letter(i);
    });
  });
  return {
    el,
    destroy: () => view?.destroy(),
    refresh: () => {
      drawSound();
      if (view) view.theme = app.theme;
    },
  };
}
