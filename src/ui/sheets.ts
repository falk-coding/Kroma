import { THEMES, fieldColor } from '../render/themes.ts';
import { shapeSvg } from '../render/stone.ts';
import type { App, Settings } from './app.ts';
import { button, dialog, h, icon, segmented, toast } from './dom.ts';
import { clock, lang, t } from './i18n.ts';

function toggle(app: App, key: 'sound' | 'music' | 'haptics' | 'autoCross' | 'bold', label: string): HTMLElement {
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.checked = app.settings[key];
  input.onchange = () => {
    (app.settings as Settings)[key] = input.checked;
    app.applySettings();
    app.sound.unlock();
    app.sound.ui();
  };
  return h('label', { class: 'toggle' }, h('span', {}, label), input);
}

export function settingsDialog(app: App, onclose?: () => void): void {
  const d = dialog('', t.settings, [
    toggle(app, 'sound', t.sound),
    toggle(app, 'music', t.music),
    'vibrate' in navigator && toggle(app, 'haptics', t.haptics),
    toggle(app, 'autoCross', t.autoCross),
    toggle(app, 'bold', t.bold),
    h('div', { class: 'toggle' }, h('span', {}, t.language),
      segmented(t.language, [{ value: 'sv', label: 'Svenska' }, { value: 'en', label: 'English' }], lang, (l) => {
        if (l === lang) return;
        document.querySelectorAll('dialog').forEach((x) => x.close());
        app.changeLang(l);
        settingsDialog(app);
      })),
    app.pro.isPro && h('div', { class: 'toggle' }, h('span', {}, t.proOn), button('small', t.revoke, () => {
      app.pro.revoke();
      d.close();
      app.reload();
    })),
  ], { onclose, closeLabel: t.close });
}

/** One tap: cross. Two taps: stone. */
export function gestures(app: App): HTMLElement {
  const { theme } = app;
  const stone = shapeSvg(theme.shapes[1].d, theme.glaze[1], theme.shapes[1].detail);
  const card = (times: string, result: string, label: string) =>
    h('div', { role: 'img', 'aria-label': label, html: `${icon.tap}<span>${times}</span>${result}` });
  return h('div', { class: 'gestures' }, card('1×', icon.cross, t.tapCross), card('2×', stone, t.tapStone));
}

export function rulePictures(app: App): HTMLElement {
  const { theme } = app;
  const S = 100;
  const board = (fields: number[], stones: [number, number][], crosses: number[], clash = '') => {
    let s = '';
    fields.forEach((f, i) => {
      s += `<rect x="${(i % 3) * S + 3}" y="${((i / 3) | 0) * S + 3}" width="94" height="94" rx="14" fill="${fieldColor(theme, f)}"/>`;
    });
    for (const c of crosses) {
      const x = (c % 3) * S + 50, y = ((c / 3) | 0) * S + 50;
      s += `<path d="M${x - 14},${y - 14}l28,28M${x + 14},${y - 14}l-28,28" stroke="${theme.ink}" stroke-width="7" stroke-linecap="round" opacity=".6"/>`;
    }
    for (const [c, f] of stones) {
      const x = (c % 3) * S + 50, y = ((c / 3) | 0) * S + 46;
      s += `<g transform="translate(${x} ${y}) scale(.78)">${shapeSvg(theme.shapes[f].d, theme.glaze[f]).replace(/<\/?svg[^>]*>/g, '')}</g>`;
    }
    if (clash) s += `<path d="${clash}" stroke="${theme.danger}" stroke-width="16" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 300 300" aria-hidden="true">${s}</svg>`;
  };
  const pic = (html: string, label: string) => h('figure', { role: 'img', 'aria-label': label, html });
  return h('div', { class: 'rule-pics' },
    pic(board([8, 8, 8, 8, 8, 8, 8, 8, 8], [[4, 1]], [1, 3, 5, 7]), t.ruleLine),
    pic(board([0, 0, 3, 0, 3, 3, 0, 0, 3], [[3, 0]], [0, 1, 6, 7]), t.ruleField),
    pic(board([2, 1, 1, 2, 2, 1, 2, 2, 1], [[3, 2], [1, 1]], [], 'M80,120L120,80'), t.ruleTouch));
}

export function rulesDialog(app: App, onclose?: () => void): void {
  const pics = rulePictures(app);
  pics.classList.add('with-text');
  [...pics.children].forEach((f) => f.append(h('figcaption', {}, f.getAttribute('aria-label')!)));
  dialog('', t.rules, [pics, gestures(app)], { onclose, closeLabel: t.close });
}

export function statsDialog(app: App): void {
  const { stats, daily } = app.progress;
  const total = stats.solved.journey + stats.solved.daily + stats.solved.zen;
  const row = (k: string, v: string) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
  const best = Object.entries(stats.best);
  dialog('', t.stats, [
    h('dl', { class: 'stats' },
      row(t.solved, String(total)), row(t.perfects, String(stats.perfect)),
      row(t.bestStreak, String(daily.streak.best)), row(t.totalTime, clock(stats.ms))),
    best.length > 0 && h('h3', {}, t.bestTimes),
    best.length
      ? h('dl', { class: 'stats' }, ...best.map(([n, ms]) => row(`${n}×${n}`, clock(ms))))
      : false,
  ], { closeLabel: t.close });
}

export function themesDialog(app: App): void {
  const list = h('div', { class: 'themes' });
  const draw = () =>
    list.replaceChildren(...THEMES.map((th) => {
      const has = app.has(th), on = app.theme.id === th.id;
      const note = has ? '' : th.unlock.by === 'levels' ? t.unlockLevels(th.unlock.n) : th.unlock.by === 'streak' ? t.unlockStreak(th.unlock.n) : '';
      const swatch = h('span', { class: 'swatch', html: [0, 1, 3].map((i) => shapeSvg(th.shapes[i].d, th.glaze[i], th.shapes[i].detail)).join('') });
      swatch.style.background = th.bg;
      return h('button', {
        type: 'button', class: 'theme', 'aria-pressed': String(on), 'aria-disabled': String(!has),
        onclick: () => {
          if (!has) return app.pro.canBuy ? proDialog(app) : toast(note);
          app.settings.theme = th.id;
          app.applySettings();
          app.sound.ui();
          draw();
          list.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
        },
      }, swatch, h('span', { class: 'theme-name' }, h('b', {}, t.themeNames[th.id]), note && h('small', {}, note)), !has && h('span', { class: 'ico', html: icon.lock }));
    }));
  draw();
  dialog('', t.themes, [list], { closeLabel: t.close, onclose: () => app.reload() });
}

export function proDialog(app: App): void {
  const finish = () => {
    document.querySelectorAll('dialog').forEach((x) => x.close());
    toast(t.proOn);
    app.sound.win([0, 2, 4], 0.1);
    app.reload();
  };
  const err = h('p', { class: 'error', role: 'alert' });
  const key = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': t.keyLabel, placeholder: t.keyLabel });
  const form = h('form', { class: 'key-form', onsubmit: async (e: Event) => {
    e.preventDefault();
    err.textContent = '';
    try {
      if (await app.pro.redeem(key.value)) finish();
      else err.textContent = t.keyBad;
    } catch {
      err.textContent = t.keyNet;
    }
  } }, key, h('button', { class: 'btn', type: 'submit' }, t.activate), err);
  form.hidden = true;
  const { theme } = app;
  dialog('pro', 'Kroma Pro', [
    h('div', { class: 'pro-stones', html: [3, 1, 2, 0, 4].map((i) => shapeSvg(theme.shapes[i].d, theme.glaze[i])).join('') }),
    h('ul', {}, ...t.proPoints.map((p) => h('li', {}, p))),
    h('div', { class: 'actions' },
      button('primary big', t.buy, async () => {
        if (await app.pro.buy()) finish();
        else form.hidden = false;
      }, { icon: icon.crown }),
      button('quiet', t.haveKey, () => {
        form.hidden = false;
        key.focus();
      })),
    form,
  ], { closeLabel: t.close });
}
