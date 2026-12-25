import { dailyNumber, dailyPuzzle } from '../game/daily.ts';
import { applyHint, getHint, type Hint } from '../game/hints.ts';
import { difficulty } from '../game/logic.ts';
import { journeyPuzzle } from '../game/journey.ts';
import { recordWin, type Mode, type Progress } from '../game/progress.ts';
import { unitCells, type Puzzle, type Unit } from '../game/rules.ts';
import { CROSS, Session, STONE } from '../game/session.ts';
import { BLEED, BoardView } from '../render/board.ts';
import { THEMES } from '../render/themes.ts';
import { onPortal } from '../monetization/ads.ts';
import type { App, Screen } from './app.ts';
import { button, dialog, h, icon, say, stars, toast } from './dom.ts';
import { clock, t } from './i18n.ts';
import { dailyScreen, zenPuzzle, zenScreen } from './modes.ts';
import { gestures, proDialog, rulePictures, rulesDialog, settingsDialog } from './sheets.ts';

interface Round {
  mode: Mode;
  key: string;
  puzzle: Puzzle;
  title: string;
  level?: number;
  date?: string;
  next: (() => void) | null;
}

export const zenKey = (z: Progress['zen']) => `z:${z.size}:${z.difficulty}:${z.seed}`;

export function playJourney(app: App, level: number): void {
  app.go(() => gameScreen(app, {
    mode: 'journey', key: `j:${level}`, puzzle: journeyPuzzle(level), title: String(level), level, next: () => playJourney(app, level + 1),
  }));
}
export function playDaily(app: App, date: string): void {
  app.go(() => gameScreen(app, {
    mode: 'daily', key: `d:${date}`, puzzle: dailyPuzzle(date), title: `${Number(date.slice(8))}/${Number(date.slice(5, 7))}`, date, next: null,
  }));
}
export function playZen(app: App): void {
  const z = app.progress.zen;
  app.go(() => gameScreen(app, {
    mode: 'zen', key: zenKey(z), puzzle: zenPuzzle(z), title: t.zen, next: () => playZen(app),
  }));
}

const LONG_PRESS = 450;
const DOUBLE_TAP = 320;
const HOP = 0.1;

function gameScreen(app: App, round: Round): Screen {
  const { puzzle, mode } = round;
  const { progress, settings, sound } = app;
  const n = puzzle.size;
  const tutorial = round.level !== undefined && round.level <= 2 ? round.level : 0;
  const s = new Session(puzzle, { lives: mode === 'zen' ? null : 3, autoCross: false, forgiving: !!tutorial }, progress.sessions[round.key]);

  const canvas = h('canvas', { class: 'board', tabindex: '0', role: 'application', 'aria-label': t.board(n) });
  const view = new BoardView(canvas, app.theme, BLEED);
  canvas.style.setProperty('--bleed', String(BLEED));
  view.bold = settings.bold;
  view.show(puzzle);
  const formOf = (region: number) => t.forms[app.theme.shapes[view.look[region]].id];

  let paused = false;
  let finished = false;
  let hint: Hint | null = null;
  let paidFor = '';
  let lastTap = { cell: -1, at: 0, changed: false, placed: false };
  let destroyed = false;

  // ---- Layout
  const livesEl = h('span', { class: 'lives' });
  const timeEl = h('span', { class: 'time', 'aria-hidden': 'true' });
  const undoBtn = button('round big', '', () => undo(), { icon: icon.undo, aria: t.undo });
  const hintBtn = button('round big', '', () => void askHint(), { icon: icon.hint, aria: t.hint });
  const badge = h('span', { class: 'badge' });
  hintBtn.append(badge);
  // Level 1 shows the rules, level 2 the two gestures. After that only the buttons you need.
  const tools = tutorial === 1 ? rulePictures(app) : tutorial === 2 ? gestures(app) : h('div', { class: 'tools' }, undoBtn, hintBtn);
  const heat = difficulty(puzzle);
  const heatEl = h('div', { class: 'heat', role: 'img', 'aria-label': t.level10(heat), html: `${icon.chili}<b>${heat}</b><small>/10</small>` });
  heatEl.style.setProperty('--heat', String((heat - 1) / 9));
  const dock = h('div', { class: 'dock' }, tools);
  const el = h(
    'main',
    { class: 'game' },
    h('header', { class: 'topbar' },
      button('round', '', () => app.home(), { icon: icon.back, aria: t.back }),
      h('h1', { class: round.title.length > 3 ? 'long' : '', 'aria-label': round.level ? t.level(round.level) : round.title }, round.title), timeEl, mode !== 'zen' && !tutorial && livesEl,
      button('round', '', () => pause(), { icon: icon.pause, aria: t.pause })),
    h('div', { class: 'board-wrap' }, canvas, !tutorial && heatEl),
    dock,
  );

  // ---- State to screen
  const sync = (origin?: number, instant = false) => {
    view.sync(puzzle.regions.map((_, c) => s.shown(c)), origin, instant);
    view.setConflicts([...new Set(s.conflicts().flat())]);
    undoBtn.disabled = !s.canUndo;
    badge.textContent = app.pro.isPro ? '∞' : String(progress.hintTokens);
    hintBtn.setAttribute('aria-label', `${t.hint}, ${badge.textContent}`);
    if (s.lives !== null) {
      livesEl.innerHTML = [1, 2, 3].map((i) => `<i class="${i <= s.lives! ? 'on' : ''}">${icon.heart}</i>`).join('');
      livesEl.setAttribute('aria-label', t.lives(s.lives));
      livesEl.setAttribute('role', 'img');
    }
  };
  const showTime = () => (timeEl.textContent = mode === 'zen' || tutorial ? '' : clock(s.ms));

  const persist = () => {
    if (finished) return;
    if (s.untouched && !s.locked.size) delete progress.sessions[round.key];
    else progress.sessions[round.key] = s.save();
    app.saveProgress();
  };

  // ---- Tutorial: a finger taps the next logical cell, once for a cross and twice for a stone. No words.
  let idle = 0;
  const guide = () => {
    clearTimeout(idle);
    view.setBeacon(null);
    if (!tutorial || finished) return;
    idle = window.setTimeout(() => {
      const step = getHint(s);
      if (!step) return;
      if (step.kind === 'eliminate') view.setBeacon(step.cells[0], 1);
      else view.setBeacon(step.cell, 2);
    }, 700);
  };

  // ---- Moves
  const filled = () => s.stones.length / n;

  function changed(origin?: number): void {
    sync(origin);
    persist();
    guide();
  }

  function place(cell: number): void {
    if (blocked()) return;
    const r = s.place(cell);
    switch (r.type) {
      case 'placed':
        sound.place(filled());
        app.buzz(12);
        if (r.conflicts.length) {
          sound.bounce();
          view.shake([...new Set(r.conflicts.flat())]);
        } else view.burst(cell, 9, 0.8);
        changed(cell);
        say(`${formOf(puzzle.regions[cell])}, ${where(cell)}`);
        if (r.solved) win();
        break;
      case 'removed':
        sound.erase();
        changed(cell);
        break;
      case 'bounced':
        sound.bounce();
        app.buzz([10, 40, 10]);
        view.shake([cell, ...r.against]);
        break;
      case 'wrong':
        sound.wrong();
        app.buzz([30, 50, 30]);
        view.shake([cell]);
        if (r.costsLife) {
          livesEl.classList.remove('hit');
          void livesEl.offsetWidth;
          livesEl.classList.add('hit');
          say(t.lives(r.livesLeft));
          changed(cell);
          if (s.failed) setTimeout(fail, 650);
        }
        break;
      case 'ignored':
        if (!finished) view.nudge(cell);
    }
  }

  /** Returns true if the board changed. */
  function toggleCross(cell: number): boolean {
    if (blocked()) return false;
    const on = s.marks[cell] !== CROSS;
    if (!s.cross([cell], on).length) {
      view.nudge(cell);
      return false;
    }
    if (on) sound.cross();
    else sound.erase();
    changed();
    return true;
  }

  /**
   * One tap crosses out, at once. A second tap on the same cell takes that back and places a stone instead,
   * so a double tap is one single move to undo.
   */
  function tap(cell: number): void {
    const now = performance.now();
    const quick = lastTap.cell === cell && now - lastTap.at < DOUBLE_TAP;
    if (quick && lastTap.placed) return; // a stray third tap
    if (quick) {
      if (lastTap.changed) s.undo();
      lastTap = { cell, at: now, changed: false, placed: true };
      return place(cell);
    }
    // In zen a stone can be lifted again
    if (s.marks[cell] === STONE && s.maxLives === null) {
      lastTap = { cell, at: now, changed: false, placed: true };
      return place(cell);
    }
    lastTap = { cell, at: now, changed: toggleCross(cell), placed: false };
  }

  function undo(): void {
    lastTap.cell = -1;
    if (blocked() || !s.undo()) return;
    sound.erase();
    changed();
  }

  function clear(): void {
    if (blocked() || !s.clear()) return;
    sound.erase();
    changed();
  }

  const blocked = () => finished || paused || hint !== null || s.failed;

  // ---- Pointer: tap or drag to cross; double tap, long press or right click for a stone
  let press: { id: number; x: number; y: number; cell: number; last: number; alt: boolean; paint: boolean | null; done: boolean; timer: number } | null = null;

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (press || (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2)) return;
    view.cursor = null;
    const cell = view.hit(e.clientX, e.clientY);
    if (cell === null || blocked()) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointers have nothing to capture */
    }
    const p = (press = { id: e.pointerId, x: e.clientX, y: e.clientY, cell, last: cell, alt: e.button === 2, paint: null as boolean | null, done: false as boolean, timer: 0 });
    if (e.pointerType !== 'mouse')
      p.timer = window.setTimeout(() => {
        if (press !== p || p.paint !== null) return;
        p.done = true;
        place(cell);
        app.buzz(18);
      }, LONG_PRESS);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = press;
    if (!p || e.pointerId !== p.id || p.done) return;
    const cell = view.hit(e.clientX, e.clientY);
    if (cell === null || cell === p.last) return;
    if (p.paint === null) {
      // A tap close to an edge may slip into the next cell
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return;
      lastTap.cell = -1;
      clearTimeout(p.timer);
      p.paint = s.marks[p.cell] !== CROSS;
      s.beginGroup();
      stroke([p.cell], p.paint);
    }
    stroke(line(p.last, cell), p.paint);
    p.last = cell;
  });
  const release = (e: PointerEvent) => {
    const p = press;
    if (!p || e.pointerId !== p.id) return;
    press = null;
    clearTimeout(p.timer);
    if (p.paint !== null) {
      s.endGroup();
      changed();
      return;
    }
    if (p.done || e.type === 'pointercancel') return;
    if (p.alt) return place(p.cell);
    tap(p.cell);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  let strokeLen = 0;
  function stroke(cells: number[], on: boolean): void {
    if (!s.cross(cells, on).length) return;
    if (on) sound.cross(strokeLen++);
    else sound.erase();
    sync();
  }
  /** Cells between two cells, so quick drags leave no gaps. */
  function line(a: number, b: number): number[] {
    const [ar, ac, br, bc] = [(a / n) | 0, a % n, (b / n) | 0, b % n];
    const len = Math.max(Math.abs(br - ar), Math.abs(bc - ac));
    return Array.from({ length: len }, (_, i) => Math.round(ar + ((br - ar) * (i + 1)) / len) * n + Math.round(ac + ((bc - ac) * (i + 1)) / len));
  }

  // ---- Keyboard
  const where = (c: number) => `${t.row(((c / n) | 0) + 1)}, ${t.col((c % n) + 1)}`;
  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'z') return undo();
    if (e.ctrlKey) return;
    if (k === 'h') return void askHint();
    if (k === 'escape') return hint ? closeHint() : finished ? undefined : pause();
    const move = { arrowup: -n, arrowdown: n, arrowleft: -1, arrowright: 1 }[k];
    if (move !== undefined) {
      if (finished) return;
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      const c = view.cursor;
      if (c === null) view.cursor = 0;
      else {
        const to = c + move;
        const wraps = Math.abs(move) === 1 && ((to / n) | 0) !== ((c / n) | 0);
        if (to >= 0 && to < n * n && !wraps) view.cursor = to;
      }
      const at = view.cursor!;
      say(`${where(at)}, ${t.field(formOf(puzzle.regions[at]))}, ${t.cellState[s.shown(at)]}`);
      return sync();
    }
    if (document.activeElement !== canvas || view.cursor === null) return;
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      place(view.cursor);
    } else if (k === 'x') toggleCross(view.cursor);
  };
  addEventListener('keydown', onKey);

  // ---- Hints
  async function askHint(): Promise<void> {
    if (blocked() || tutorial) return;
    const position = s.marks.join('');
    if (paidFor !== position && !app.pro.isPro && progress.hintTokens <= 0) return outOfHints();
    const found = getHint(s);
    if (!found) return;
    if (paidFor !== position) {
      if (!app.pro.isPro) progress.hintTokens--;
      s.hints++;
      paidFor = position;
    }
    hint = found;
    s.autoCross = true; // while explaining, show what the stones rule out, or "only one cell left" makes no sense
    sound.hint();
    const [text, focus] = explain(found);
    const target = found.kind === 'eliminate' ? found.cells : [found.cell];
    view.setOverlay({ focus, target, kind: found.kind === 'place' ? 'place' : found.kind === 'eliminate' ? 'cross' : 'wrong' });
    const go = button('primary', '', () => {
      const h0 = hint!;
      closeHint();
      if (h0.kind === 'place') return place(h0.cell);
      applyHint(s, h0);
      if (h0.kind === 'eliminate') sound.cross();
      else sound.erase();
      changed();
    }, { icon: icon.check, aria: t.apply });
    dock.replaceChildren(h('div', { class: 'hint-card', role: 'status' }, button('round small', '', () => closeHint(), { icon: icon.close, aria: t.gotIt }), h('p', {}, text), go));
    go.focus({ preventScroll: true });
    sync();
    persist();
  }

  function closeHint(): void {
    hint = null;
    s.autoCross = false;
    view.setOverlay(null);
    dock.replaceChildren(tools);
    sync();
  }

  function explain(x: Hint): [text: string, focus: number[]] {
    if (x.kind === 'wrong-stone') return [t.hWrongStone, []];
    if (x.kind === 'wrong-cross') return [t.hWrongCross, []];
    const cells = (us: Unit[]) => us.flatMap((u) => unitCells(puzzle, u));
    if (x.kind === 'place') return [t.hSingle[x.unit.type], cells([x.unit])];
    const k = x.units.length;
    const byField = x.units[0].type === 'region';
    if (x.technique === 'block') return [t.hBlock[x.units[0].type], cells(x.units)];
    if (k === 1) return [byField ? t.hFieldInLine : t.hLineInField, x.evidence];
    return [byField ? t.hFieldsShare(k) : t.hLinesShare(k), x.evidence];
  }

  function outOfHints(): void {
    const d = dialog('', t.hintsOut, [
      h('div', { class: 'actions' },
        button('primary', app.ads.kind === 'ads' ? t.hintAd : t.hintFree, async () => {
          d.close();
          if (!(await app.reward('hint'))) return;
          progress.hintTokens++;
          app.saveProgress();
          sync();
          void askHint();
        }, { icon: app.ads.kind === 'ads' ? icon.ad : icon.hint }),
        app.pro.canBuy && button('', 'piqi-niqi Pro', () => {
          d.close();
          proDialog(app);
        }, { icon: icon.crown })),
    ], { closeLabel: t.close });
  }

  // ---- Pause, fail, win
  function pause(): void {
    if (paused || finished || s.failed) return;
    paused = true;
    persist();
    app.ads.gameplayStop();
    el.classList.add('veiled');
    const d = dialog('pause', t.pause, [
      button('primary play', '', () => d.close(), { icon: icon.play, aria: t.resumeGame }),
      h('div', { class: 'rounds' },
        button('round', '', () => {
          restart();
          d.close();
        }, { icon: icon.restart, aria: t.restart }),
        button('round', '', () => {
          paused = false;
          clear();
          d.close();
        }, { icon: icon.clear, aria: t.clear, disabled: s.untouched }),
        button('round', '', () => rulesDialog(app), { icon: icon.help, aria: t.rules }),
        button('round', '', () => settingsDialog(app), { icon: icon.settings, aria: t.settings }),
        button('round', '', () => {
          d.close();
          app.home();
        }, { icon: icon.home, aria: t.quit })),
    ], {
      closeLabel: t.close,
      onclose: () => {
        paused = false;
        el.classList.remove('veiled');
        if (!destroyed) app.ads.gameplayStart();
      },
    });
  }

  function restart(): void {
    s.restart();
    paidFor = '';
    sound.erase();
    changed();
    showTime();
  }

  function fail(): void {
    if (destroyed || !s.failed) return;
    app.ads.gameplayStop();
    const withAd = app.ads.kind === 'ads' && !app.pro.isPro;
    const d = dialog('', t.failTitle, [
      h('div', { class: 'actions' },
        button('primary', withAd ? t.reviveAd : t.revive, async () => {
          if (!(await app.reward('continue'))) return;
          s.revive();
          d.close();
          changed();
          app.ads.gameplayStart();
        }, { icon: withAd ? icon.ad : icon.heart }),
        h('div', { class: 'rounds' },
          button('round', '', () => {
            restart();
            d.close();
            app.ads.gameplayStart();
          }, { icon: icon.restart, aria: t.restart }),
          button('round', '', () => {
            d.close();
            app.home();
          }, { icon: icon.home, aria: t.quit }))),
    ], { dismiss: false });
  }

  function win(): void {
    finished = true;
    el.classList.add('over');
    clearTimeout(idle);
    view.setBeacon(null);
    view.cursor = null;
    app.ads.gameplayStop();
    const before = THEMES.filter((x) => app.has(x));
    const out = recordWin(progress, { mode, size: n, ms: Math.round(s.ms), stars: s.stars, level: round.level, date: round.date });
    delete progress.sessions[round.key];
    if (mode === 'zen') progress.zen.seed++;
    app.countSolve();
    app.saveProgress();
    const fresh = THEMES.filter((x) => app.has(x) && !before.includes(x));

    const order = s.stones;
    setTimeout(() => {
      if (destroyed) return;
      sound.win(order.length, HOP);
      view.celebrate(order, HOP);
      order.forEach((c, i) => setTimeout(() => !destroyed && view.burst(c, 14, 1.5), i * HOP * 1000 + 180));
      app.buzz([20, 60, 20, 60, 50]);
    }, 420);
    setTimeout(() => !destroyed && showWin(out, fresh.map((x) => x.id)), tutorial ? 1500 : 1100 + order.length * HOP * 1000);
  }

  function showWin(out: ReturnType<typeof recordWin>, fresh: (typeof THEMES)[number]['id'][]): void {
    const perfect = s.stars === 3 && mode !== 'zen';
    const word = perfect ? t.perfect : t.won;
    const facts: string[] = [];
    if (mode !== 'zen' && !tutorial) facts.push(clock(s.ms));
    if (out.record) facts.push(t.record);
    const onward = button('primary play', '', async () => {
      onward.disabled = true;
      await app.betweenLevels();
      round.next!();
    }, { icon: icon.next, aria: mode === 'zen' ? t.again : t.next });
    const leave = () => (mode === 'daily' ? app.go(() => dailyScreen(app)) : mode === 'zen' ? app.go(() => zenScreen(app)) : app.home());
    dock.replaceChildren(h('div', { class: 'win' },
      mode !== 'zen' && stars(s.stars),
      h('h2', {}, word),
      (facts.length > 0 || out.freeHint || !!out.streak) && h('p', { class: 'facts' }, facts.join('  '),
        !!out.streak && h('span', { role: 'img', 'aria-label': t.streak(out.streak), html: icon.star }, String(out.streak)),
        out.freeHint && h('span', { role: 'img', 'aria-label': `+1 ${t.hint}`, html: icon.hint }, '+1')),
      ...fresh.map((id) => button('unlock', t.themeNames[id], () => {
        settings.theme = id;
        app.applySettings();
      }, { icon: icon.themes, aria: `${t.use}: ${t.themeNames[id]}` })),
      h('div', { class: 'win-row' },
        button('round big', '', leave, { icon: icon.home, aria: t.back }),
        mode === 'daily' && button('primary', t.share, () => void share(), { icon: icon.share }),
        round.next && onward)));
    say(word);
    (round.next ? onward : dock.querySelector<HTMLElement>('.primary'))?.focus({ preventScroll: true });
  }

  async function share(): Promise<void> {
    const url = location.protocol.startsWith('http') && !onPortal() ? `\n${location.origin}${location.pathname}` : '';
    const text = `piqi-niqi ${dailyNumber(round.date!)}  ${n}×${n}\n${'⭐'.repeat(s.stars)}  ${clock(s.ms)}${url}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ text });
      } catch (e) {
        // Closing the share sheet is a choice. Anything else (sandboxed frames) falls back to copying.
        if ((e as Error).name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(text).then(() => toast(t.copied), () => toast(text, 9000));
  }

  // ---- Clock
  let last = performance.now();
  const ticker = setInterval(() => {
    const now = performance.now();
    if (!paused && !finished && !document.hidden && !s.failed && !document.querySelector('dialog[open]')) s.ms += Math.min(1000, now - last);
    last = now;
    showTime();
  }, 250);

  sync(undefined, true);
  showTime();
  guide();
  app.ads.gameplayStart();
  if (s.failed) setTimeout(fail, 300);

  return {
    el,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      persist();
      clearInterval(ticker);
      clearTimeout(idle);
      removeEventListener('keydown', onKey);
      view.destroy();
      if (!finished) app.ads.gameplayStop();
    },
    refresh() {
      view.setTheme(app.theme, settings.bold);
      sync();
    },
    onHide: persist,
  };
}
