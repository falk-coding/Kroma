/** End-to-end smoke test in a real browser. Run `npm run build:demo` first, then `npm run e2e [-- <screenshot dir>]`. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'error' });
const url = 'http://localhost:4179/';
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const problems = [];
const check = (ok, what) => {
  console.log(ok ? '  ok ' : 'FAIL ', what);
  if (!ok) problems.push(what);
};

async function open(name, opts, save = {}) {
  const ctx = await browser.newContext({ locale: 'sv-SE', ...opts });
  await ctx.addInitScript((s) => {
    if (sessionStorage.seeded) return;
    sessionStorage.seeded = 1;
    for (const [k, v] of Object.entries(s)) localStorage.setItem('piqi-niqi:' + k, JSON.stringify(v));
  }, save);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`));
  await page.goto(url);
  const shot = async (id) => out && page.screenshot({ path: `${out}/${name}-${id}.png` });
  return { page, ctx, shot };
}

/** Uses the hint button's own logic to know the answer: solve via the game modules served by nothing but the DOM. */
async function tapCell(page, size, cell, opts = {}) {
  const b = await page.locator('.board').boundingBox();
  const side = b.width / 1.16;
  b.x += side * 0.08;
  b.y += side * 0.08;
  const pad = side * 0.022, c = (side - 2 * pad) / size;
  await page.mouse.click(b.x + pad + ((cell % size) + 0.5) * c, b.y + pad + (Math.floor(cell / size) + 0.5) * c, opts);
}
const stoneAt = (page, size, cell) => tapCell(page, size, cell, { clickCount: 2 });
const progress = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('piqi-niqi:progress') ?? '{}'));

const { journeyPuzzle } = await import('../src/game/journey.ts');
const { dailyPuzzle, dateKey } = await import('../src/game/daily.ts');
const cells = (p) => p.solution.map((c, r) => r * p.size + c);

async function solve(page, p) {
  for (const c of cells(p)) {
    await stoneAt(page, p.size, c);
    await page.waitForTimeout(60);
  }
  await page.locator('.win').waitFor({ timeout: 6000 }).catch(async (e) => {
    if (out) await page.screenshot({ path: `${out}/stuck.png` });
    const saved = Object.values((await progress(page)).sessions ?? {})[0];
    throw new Error(`not solved: ${saved?.marks} want ${cells(p)} dialogs ${await page.locator('dialog[open]').count()} ${e.message}`);
  });
}

async function firstRun() {
  const { page, shot, ctx } = await open('phone', devices['iPhone 13']);
  await page.waitForTimeout(1500);
  await shot('title');
  await page.getByRole('button', { name: 'Spela', exact: true }).click();
  await page.waitForTimeout(1100);
  await shot('tutorial1');
  const p1 = journeyPuzzle(1);
  await tapCell(page, 4, p1.solution[0]);
  await page.waitForTimeout(500);
  check((await page.locator('.win').count()) === 0 && (await progress(page)).sessions['j:1'].marks[p1.solution[0]] === '1', 'one tap crosses');
  await stoneAt(page, 4, p1.solution[0]);
  await page.waitForTimeout(450);
  await shot('tutorial1-first');
  for (const c of cells(p1).slice(1)) await stoneAt(page, 4, c);
  await page.waitForTimeout(700);
  await shot('win-moment');
  await page.locator('.win').waitFor();
  await shot('win');
  await page.getByRole('button', { name: 'Nästa bana' }).click();
  await page.waitForTimeout(1400);
  await shot('tutorial2');
  await solve(page, journeyPuzzle(2));
  await page.getByRole('button', { name: 'Nästa bana' }).click();
  await page.waitForTimeout(600);
  const p3 = journeyPuzzle(3);
  // Hint explains, costs one token, and can be carried out
  await page.getByRole('button', { name: /^Ledtråd/ }).click();
  await page.waitForTimeout(400);
  await shot('hint');
  check((await progress(page)).hintTokens === 4, 'a hint costs one token');
  await page.getByRole('button', { name: 'Gör det', exact: true }).click();
  // A wrong stone costs a life
  const { Session } = await import('../src/game/session.ts');
  const s = new Session(p3, { lives: 3, autoCross: true }, (await progress(page)).sessions['j:3']);
  const seen = p3.regions.findIndex((_, c) => s.shown(c) === 'auto');
  if (seen >= 0) {
    await tapCell(page, 5, seen);
    check((await progress(page)).sessions['j:3'].marks[seen] === '1', 'cells seen by a stone are left for the player to cross');
    await shot('manual');
  }
  const wrong = p3.regions.findIndex((_, c) => s.shown(c) === 'empty' && !s.isSolution(c));
  if (wrong >= 0) {
    await tapCell(page, 5, wrong);
    await page.waitForTimeout(100);
    check((await page.locator('.lives i.on').count()) === 3, 'crossing never costs a life');
    await page.waitForTimeout(400);
    await stoneAt(page, 5, wrong);
    await page.waitForTimeout(150);
    await shot('wrong');
    check((await page.locator('.lives i.on').count()) === 2, 'a wrong stone costs a life');
  }
  await page.reload();
  await page.getByRole('button', { name: /Fortsätt/ }).click();
  await page.waitForTimeout(300);
  check(wrong < 0 || (await page.locator('.lives i.on').count()) === 2, 'a game in progress survives a reload');
  await page.getByRole('button', { name: 'Paus' }).click();
  await page.waitForTimeout(300);
  await shot('pause');
  await page.getByRole('button', { name: 'Regler' }).click();
  await page.waitForTimeout(300);
  await shot('rules');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.locator('.game:not(.veiled)').waitFor(); // the board is locked while it is blurred
  await solve(page, p3);
  check((await progress(page)).stars.length === 3, 'three levels finished');
  await ctx.close();
}

const veteran = {
  progress: {
    stars: Array.from({ length: 47 }, (_, i) => 3 - (i % 4 === 1 ? 1 : 0) - (i % 11 === 5 ? 1 : 0)),
    daily: { done: {}, unlocked: [], streak: { current: 4, best: 8, last: null } },
    stats: { solved: { journey: 47, daily: 9, zen: 12 }, best: { 4: 9000, 5: 41000, 6: 83000, 7: 154000 }, ms: 9_340_000, perfect: 31 },
    hintTokens: 0,
  },
  ads: { solved: 56, solvedSinceAd: 9, lastAdAt: 0 },
};
{
  const { addDays } = await import('../src/game/daily.ts');
  const today = dateKey();
  for (const i of [1, 2, 3, 4, 7, 9, 12]) veteran.progress.daily.done[addDays(today, -i)] = { ms: 90000 + i * 7000, stars: 1 + (i % 3) };
  veteran.progress.daily.streak.last = addDays(today, -1);
}

async function returning() {
  const { page, shot, ctx } = await open('vet', devices['iPhone 13'], veteran);
  await page.waitForTimeout(1300);
  await shot('title');
  await page.getByRole('button', { name: 'Banor' }).click();
  await page.waitForTimeout(300);
  await shot('journey');
  await page.locator('.level.now').click();
  await page.waitForTimeout(400);
  await shot('game');
  // Out of hints: rewarded ad, then the hint opens by itself
  await page.getByRole('button', { name: /^Ledtråd/ }).click();
  await page.getByRole('button', { name: /Se reklam/ }).click();
  await page.waitForTimeout(500);
  await shot('ad');
  await page.getByRole('button', { name: 'Hämta', exact: true }).click({ timeout: 6000 });
  await page.locator('.hint-card').waitFor();
  check(true, 'a rewarded ad pays out a hint');
  await page.getByRole('button', { name: 'Stäng ledtråden' }).click();
  const p = journeyPuzzle(48);
  await solve(page, p);
  await page.getByRole('button', { name: 'Nästa bana' }).click();
  await page.waitForTimeout(500);
  check((await page.locator('.mock-ad').count()) === 0, 'no interstitial right after a rewarded ad');
  await page.getByRole('button', { name: 'Tillbaka' }).click();
  // Daily
  await page.getByRole('button', { name: /^Dagens/ }).click();
  await page.waitForTimeout(400);
  await shot('daily');
  await page.getByRole('button', { name: 'Spela', exact: true }).click();
  await solve(page, dailyPuzzle(dateKey()));
  await shot('daily-win');
  check((await progress(page)).daily.streak.current === 5, 'the daily extends the streak');
  await page.getByRole('button', { name: 'Tillbaka' }).last().click();
  await page.getByRole('button', { name: 'Tillbaka' }).click();
  // Themes and Pro
  await page.getByRole('button', { name: 'Teman' }).click();
  await page.waitForTimeout(300);
  await shot('themes');
  await page.locator('.theme', { hasText: 'Godis' }).click({ force: true });
  await page.waitForTimeout(300);
  await shot('pro');
  await page.getByRole('button', { name: 'Köp Pro' }).click();
  await page.waitForTimeout(400);
  check((await page.getByRole('button', { name: 'Pro', exact: true }).count()) === 0, 'Pro removes the ad button');
  await page.getByRole('button', { name: 'Statistik' }).click();
  await page.waitForTimeout(300);
  await shot('stats');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Inställningar' }).click();
  await page.waitForTimeout(300);
  await shot('settings');
  await page.getByRole('radio', { name: 'English' }).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);
  await shot('title-en');
  await ctx.close();
}

async function interstitial() {
  const { page, ctx } = await open('ads', { viewport: { width: 1280, height: 800 } }, { ...veteran, progress: { ...veteran.progress, hintTokens: 5 } });
  await page.getByRole('button', { name: /Fortsätt/ }).click();
  await page.waitForTimeout(300);
  await solve(page, journeyPuzzle(48));
  await page.getByRole('button', { name: 'Nästa bana' }).click();
  await page.locator('.mock-ad').waitFor({ timeout: 2000 });
  check(true, 'an interstitial shows between levels for a seasoned player');
  await page.getByRole('button', { name: 'Fortsätt spela' }).click({ timeout: 6000 });
  await page.getByRole('heading', { name: 'Bana 49' }).waitFor();
  await ctx.close();
}

async function lives() {
  const { page, shot, ctx } = await open('fail', { ...devices['iPhone SE'] }, { ...veteran, entitlement: { license: { key: 'x', since: 1 } } });
  await page.getByRole('button', { name: /Fortsätt/ }).click();
  await page.waitForTimeout(300);
  await shot('small');
  const p = journeyPuzzle(48);
  const wrong = p.regions.map((_, c) => c).filter((c) => !cells(p).includes(c)).slice(0, 3);
  for (const c of wrong) {
    await stoneAt(page, p.size, c);
    await page.waitForTimeout(80);
  }
  await page.getByRole('heading', { name: 'Slut på liv' }).waitFor();
  await shot('failed');
  await page.getByRole('button', { name: 'Få ett liv' }).click();
  await solve(page, p);
  check((await progress(page)).stars[47] === 1, 'revive works and gives one star');
  await ctx.close();
}

async function input() {
  const { page, shot, ctx } = await open('desk', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }, veteran);
  await page.waitForTimeout(1300);
  await shot('title');
  await page.getByRole('button', { name: /^Zen/ }).click();
  await page.getByRole('radio', { name: '9', exact: true }).click();
  await page.getByRole('radio', { name: 'Svår' }).click();
  await page.waitForTimeout(400);
  await shot('zen');
  await page.getByRole('button', { name: 'Nytt pussel' }).click();
  await page.waitForTimeout(300);
  const marks = async () => Object.values((await progress(page)).sessions)[0]?.marks ?? '';
  const count = (m, x) => [...m].filter((y) => y === x).length;
  await tapCell(page, 9, 40, { button: 'right' });
  check((await marks())[40] === '2', 'right click places a stone');
  await tapCell(page, 9, 40);
  check((await marks()) === '', 'one tap lifts a stone in zen');
  await page.waitForTimeout(400);
  await tapCell(page, 9, 40);
  check((await marks())[40] === '1', 'one tap crosses at once');
  const b = await page.locator('.board').boundingBox();
  await page.mouse.move(b.x + b.width * 0.12, b.y + b.height * 0.12);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.88, b.y + b.height * 0.12, { steps: 3 });
  await page.mouse.up();
  check(count(await marks(), '1') === 10, 'a quick drag crosses the whole row');
  await page.keyboard.press('z');
  check(count(await marks(), '1') === 1, 'undo takes the whole stroke');
  await stoneAt(page, 9, 20);
  await stoneAt(page, 9, 24);
  await page.waitForTimeout(700);
  await shot('conflict');
  check(count(await marks(), '2') === 2, 'zen keeps clashing stones');
  await page.keyboard.press('z');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('x');
  check((await marks())[1] === '1' || (await marks())[1] === '0', 'keyboard reaches the board');
  await page.waitForTimeout(300);
  await shot('game');
  await page.getByRole('button', { name: 'Paus' }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Rensa' }).click();
  await page.locator('.game:not(.veiled)').waitFor();
  check((await marks()) === '', 'clear empties the board');
  await stoneAt(page, 9, 60);
  check((await marks())[60] === '2', 'double tap places a stone');
  await page.keyboard.press('z');
  check((await marks()) === '', 'a double tap is one move to undo');
  await tapCell(page, 9, 60, { clickCount: 3 });
  check((await marks())[60] === '2', 'a stray third tap does nothing');
  await ctx.close();

  const touch = await open('touch', { ...devices['iPhone 13'] }, veteran);
  await touch.page.getByRole('button', { name: /Fortsätt/ }).tap();
  await touch.page.waitForTimeout(300);
  const box = await touch.page.locator('.board').boundingBox();
  const cdp = await touch.ctx.newCDPSession(touch.page);
  const first = journeyPuzzle(48).solution[0];
  const at = { x: box.x + box.width * (0.08 + (0.84 * (first + 0.5)) / 7) , y: box.y + box.height * 0.13 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await touch.page.waitForTimeout(600);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check((await progress(touch.page)).sessions['j:48']?.marks[first] === '2', 'long press places a stone');
  await touch.ctx.close();

  const land = await open('land', { viewport: { width: 844, height: 390 } }, { ...veteran, settings: { theme: 'botanisk', bold: true } });
  await land.page.waitForTimeout(1300);
  await land.shot('title');
  await land.page.getByRole('button', { name: /Fortsätt/ }).click();
  await land.page.waitForTimeout(300);
  const lp = journeyPuzzle(48);
  for (const c of cells(lp).slice(0, 4)) await stoneAt(land.page, lp.size, c);
  await land.page.waitForTimeout(900);
  await land.shot('game');
  await land.ctx.close();
}

try {
  const results = await Promise.allSettled([firstRun(), returning(), interstitial(), lives(), input()]);
  for (const r of results) if (r.status === 'rejected') problems.push(String(r.reason?.stack ?? r.reason).slice(0, 700));
} finally {
  await browser.close();
  await server.close();
}
console.log(problems.length ? `\n${problems.length} problem(s):\n${problems.join('\n')}` : '\nAll good');
process.exit(problems.length ? 1 : 0);
