import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAds } from '../src/monetization/ads.ts';
import { closedShop, createShop, EntitlementService, lemonSqueezyShop, mockShop } from '../src/monetization/entitlements.ts';
import { mayShowInterstitial, newAdState, onAdShown, onSolved, POLICY } from '../src/monetization/policy.ts';
import { merge } from '../src/storage/store.ts';

const labels = () => ({ title: '', body: '', reward: '', skip: '', close: '' });
afterEach(() => vi.unstubAllGlobals());

describe('interstitial policy', () => {
  const HOUR = 3_600_000;
  it('leaves new players alone', () => {
    const s = newAdState();
    for (let i = 1; i < POLICY.graceSolves; i++) {
      onSolved(s);
      expect(mayShowInterstitial(s, HOUR, false)).toBe(false);
    }
    onSolved(s);
    expect(mayShowInterstitial(s, HOUR, false)).toBe(true);
  });
  it('needs both enough solves and enough time after any ad', () => {
    const s = newAdState();
    for (let i = 0; i < 10; i++) onSolved(s);
    onAdShown(s, HOUR);
    expect(mayShowInterstitial(s, HOUR * 2, false)).toBe(false);
    for (let i = 0; i < POLICY.minSolvesBetween; i++) onSolved(s);
    expect(mayShowInterstitial(s, HOUR + POLICY.cooldownMs - 1, false)).toBe(false);
    expect(mayShowInterstitial(s, HOUR + POLICY.cooldownMs, false)).toBe(true);
  });
  it('never shows for Pro', () => {
    expect(mayShowInterstitial({ solved: 99, solvedSinceAd: 99, lastAdAt: 0 }, HOUR, true)).toBe(false);
  });
});

describe('ads', () => {
  it('without ads the reward is simply given', async () => {
    const ads = await createAds('none', labels);
    expect(ads.kind).toBe('none');
    expect(await ads.showRewarded('hint')).toBe(true);
  });
  it('falls back to no ads when an SDK fails to start', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await createAds('crazygames', labels)).kind).toBe('none');
  });
});

describe('entitlements', () => {
  it('unlocks, notifies and revokes', async () => {
    const e = new EntitlementService(mockShop);
    const seen = vi.fn();
    e.onChange(seen);
    expect(await e.redeem('short')).toBe(false);
    expect(e.isPro).toBe(false);
    expect(await e.buy()).toBe(true);
    expect(e.isPro).toBe(true);
    expect(new EntitlementService(mockShop).isPro).toBe(true); // persisted
    e.revoke();
    expect(e.isPro).toBe(false);
    expect(seen).toHaveBeenCalledTimes(2);
  });
  it('sells nothing unless the build is configured', () => {
    expect(createShop({})).toBe(closedShop);
    expect(createShop({ VITE_SHOP: 'lemonsqueezy' })).toBe(closedShop);
    expect(new EntitlementService(closedShop).canBuy).toBe(false);
  });
  it('accepts Lemon Squeezy keys only for the right product', async () => {
    const reply = (body: object) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body))));
    const shop = lemonSqueezyShop('https://example.test', '42');
    reply({ activated: true, instance: { id: 'i1' }, meta: { product_id: 42 } });
    expect(await shop.redeem(' KEY ')).toMatchObject({ key: 'KEY', instance: 'i1' });
    reply({ activated: true, instance: { id: 'i1' }, meta: { product_id: 7 } });
    expect(await shop.redeem('KEY')).toBeNull();
    reply({ activated: false, error: 'expired' });
    expect(await shop.redeem('KEY')).toBeNull();
  });
});

describe('storage merge', () => {
  it('keeps saved values, fills in new fields and ignores junk', () => {
    const d = { a: 1, b: { c: 2, d: 'x' }, list: [] as number[], n: null as number | null };
    expect(merge(d, { a: 5, b: { c: 'bad' }, list: [1], n: 3 })).toEqual({ a: 5, b: { c: 2, d: 'x' }, list: [1], n: 3 });
    expect(merge(d, null)).toBe(d);
  });
});
