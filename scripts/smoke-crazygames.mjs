// Plays the CrazyGames builds in a frame, against a stand-in for their SDK. Usage: node scripts/smoke-crazygames.mjs <basic dir> <full dir> [screenshot dir]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { journeyPuzzle } from '../src/game/journey.ts';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [basic, full, shots] = process.argv.slice(2);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const server = createServer((q, r) => {
  const path = q.url.split('?')[0];
  if (path === '/frame') return r.setHeader('content-type', 'text/html'), r.end('<body style="margin:0"><iframe id="f" style="border:0;width:100vw;height:100vh;display:block"></iframe>');
  try {
    r.setHeader('content-type', types[path.split('.').pop()] ?? 'application/octet-stream');
    r.end(readFileSync(path.replace('/basic', basic).replace('/full', full)));
  } catch {
    r.statusCode = 404;
    r.end();
  }
}).listen(4195);
const SDK = `window.log=[];window.CrazyGames={SDK:{init:async()=>{},ad:{requestAd(t,cb){log.push('ad:'+t);cb.adStarted?.();setTimeout(cb.adFinished,50)}},
 game:{gameplayStart(){log.push('start')},gameplayStop(){log.push('stop')},settings:{muteAudio:false},addSettingsChangeListener(f){window.portalMute=(m)=>f({muteAudio:m})}}}}`;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const check = (ok, what) => (console.log(ok ? '  ok ' : 'FAIL ', what), ok || bad++);

async function open(build, options, progress, sdk = true) {
  const ctx = await browser.newContext({ locale: 'en-US', ...options });
  await ctx.route('https://sdk.crazygames.com/**', (r) => (sdk ? r.fulfill({ contentType: 'text/javascript', body: SDK }) : r.abort()));
  await ctx.addInitScript((p) => {
    if (p) localStorage['piqi-niqi:progress'] = JSON.stringify(p);
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode && !window.meter) connect.call(this, (window.meter = this.context.createAnalyser()));
      return connect.call(this, to, ...rest);
    };
    window.peak = () => {
      const f = new Float32Array(window.meter.fftSize);
      window.meter.getFloatTimeDomainData(f);
      return Math.max(...f.map(Math.abs));
    };
  }, progress);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `${build}: ${e.message}`));
  page.on('response', (r) => r.status() > 399 && check(false, `${build}: ${r.status()} ${r.url()}`));
  await page.goto('http://localhost:4195/frame');
  await page.evaluate((b) => (document.getElementById('f').src = `/${b}/index.html`), build);
  await page.frameLocator('#f').locator('.board, .play').first().waitFor();
  await page.waitForTimeout(900);
  return { page, ctx, game: page.frames()[1] };
}
async function solve(page, game, level) {
  const p = journeyPuzzle(level), b = await game.locator('.board').boundingBox();
  const side = b.width / 1.16, pad = side * 0.022, c = (side - 2 * pad) / p.size;
  for (const [r, col] of p.solution.entries()) {
    await page.mouse.dblclick(b.x + side * 0.08 + pad + (col + 0.5) * c, b.y + side * 0.08 + pad + (r + 0.5) * c);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(1800);
}
const log = (game) => game.evaluate(() => window.log);
const played = (n, extra) => ({ stars: Array(n).fill(3), ...extra });

const jobs = [
  async () => {
    const { page, game, ctx } = await open('basic', { viewport: { width: 907, height: 510 } });
    check((await game.locator('.board').count()) === 1, 'a new player is in the first level without a click');
    check((await log(game)).join() === 'start', 'gameplayStart is reported once');
    await solve(page, game, 1);
    check((await log(game)).at(-1) === 'stop', 'gameplayStop is reported when the level is solved');
    check((await game.evaluate(() => window.peak())) > 0.005, 'there is sound');
    await game.evaluate(() => window.portalMute(true));
    await page.waitForTimeout(3500);
    check((await game.evaluate(() => window.peak())) < 0.002, 'the portal can mute the game');
    await ctx.close();
  },
  async () => {
    const { page, game, ctx } = await open('basic', { viewport: { width: 907, height: 510 } }, played(20, { hintTokens: 0 }));
    await game.locator('.play').click();
    await page.waitForTimeout(700);
    await game.getByRole('button', { name: /^Hint/ }).click();
    await page.waitForTimeout(400);
    check((await game.getByRole('button', { name: /ad\b/i }).count()) === 0, 'Basic Launch never mentions ads');
    await game.locator('dialog .btn.primary').click();
    await page.waitForTimeout(500);
    check((await game.locator('.hint-card, .dock .hint').count()) > 0 || !(await log(game)).some((x) => x.startsWith('ad')), 'out of hints: a new one is free');
    await ctx.close();
  },
  async () => {
    const { page, game, ctx } = await open('full', { viewport: { width: 907, height: 510 } }, played(20, { hintTokens: 0 }));
    await game.locator('.play').click();
    await page.waitForTimeout(700);
    await game.getByRole('button', { name: /^Hint/ }).click();
    await page.waitForTimeout(400);
    await game.locator('dialog .btn.primary').click();
    await page.waitForTimeout(700);
    check((await log(game)).includes('ad:rewarded'), 'Full Launch asks for a rewarded ad');
    await ctx.close();
  },
  async () => {
    const { game, ctx } = await open('basic', { viewport: { width: 907, height: 510 } }, null, false);
    check((await game.locator('.board').count()) === 1, 'the game starts even if the SDK is blocked');
    await ctx.close();
  },
  // The frame sizes in their documentation, with the biggest board
  ...[[800, 450], [907, 510], [1077, 606], [1216, 684], [1920, 1080]].map(([width, height]) => async () => {
    const { page, game, ctx } = await open('basic', { viewport: { width, height } }, played(229));
    if (shots) await page.screenshot({ path: `${shots}/title-${width}.png` });
    await game.locator('.play').click();
    await page.waitForTimeout(800);
    const fits = await game.evaluate(() => {
      const over = [...document.querySelectorAll('.board, button')].filter((e) => {
        const r = e.getBoundingClientRect(), m = e.matches('.board') ? r.width * 0.06 : 0;
        return r.width && (r.left + m < 0 || r.top + m < 0 || r.right - m > innerWidth || r.bottom - m > innerHeight);
      });
      const small = [...document.querySelectorAll('body *')].filter((e) => e.childElementCount === 0 && e.textContent.trim() && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11 && !e.closest('.sr'));
      return { over: over.length, small: small.length, scroll: document.documentElement.scrollHeight - innerHeight };
    });
    check(!fits.over && !fits.small && fits.scroll <= 0, `${width}×${height}: all fits, no text under 11 px ${JSON.stringify(fits)}`);
    if (shots) await page.screenshot({ path: `${shots}/game-${width}.png` });
    await ctx.close();
  }),
  async () => {
    const { page, game, ctx } = await open('basic', devices['iPhone 13']);
    check((await game.locator('.board').count()) === 1, 'works on a phone');
    if (shots) await page.screenshot({ path: `${shots}/phone.png` });
    await ctx.close();
  },
];
const results = await Promise.allSettled(jobs.map((j) => j()));
for (const r of results) if (r.status === 'rejected') check(false, String(r.reason).slice(0, 300));
await browser.close();
server.close();
console.log(bad ? `${bad} problem(s)` : 'All good');
process.exit(bad ? 1 : 0);
