import { afterEach, expect, test, vi } from 'vitest';
import { createAds } from '../src/monetization/ads.ts';

afterEach(() => vi.unstubAllGlobals());

function portal() {
  let listener = (_: { muteAudio?: boolean }) => {};
  const asked: string[] = [];
  let fail = false;
  const SDK = {
    init: async () => {},
    ad: { requestAd: (type: string, cb: { adFinished(): void; adError(e: unknown): void }) => (asked.push(type), fail ? cb.adError('unfilled') : cb.adFinished()) },
    game: { gameplayStart() {}, gameplayStop() {}, settings: { muteAudio: true }, addSettingsChangeListener: (cb: typeof listener) => (listener = cb) },
  };
  vi.stubGlobal('window', { CrazyGames: { SDK } });
  vi.stubGlobal('document', { createElement: () => ({}), head: { append: (s: { onload(): void }) => s.onload() } });
  return { asked, change: (muteAudio: boolean) => listener({ muteAudio }), fail: () => (fail = true) };
}
const labels = () => ({ title: '', body: '', reward: '', skip: '', close: '' });

test('Basic Launch never asks for an ad, and rewards are free', async () => {
  const p = portal();
  const ads = await createAds('crazygames-basic', labels);
  expect(ads.kind).toBe('none');
  expect(await ads.showRewarded('hint')).toBe(true);
  await ads.showInterstitial('between-levels');
  expect(p.asked).toEqual([]);
});

test('Full Launch uses real ads, and a failed ad gives no reward', async () => {
  const p = portal();
  const ads = await createAds('crazygames', labels);
  expect(ads.kind).toBe('ads');
  expect(await ads.showRewarded('hint')).toBe(true);
  p.fail();
  expect(await ads.showRewarded('hint')).toBe(false);
  await ads.showInterstitial('between-levels');
  expect(p.asked).toEqual(['rewarded', 'rewarded', 'midgame']);
});

test('the mute button of the portal is followed from the start and on every change', async () => {
  const p = portal(), seen: boolean[] = [];
  (await createAds('crazygames-basic', labels)).onMute!((m) => seen.push(m));
  p.change(false);
  p.change(true);
  expect(seen).toEqual([true, false, true]);
});
