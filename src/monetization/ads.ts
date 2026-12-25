/** The game only knows this interface. Add a platform by writing one adapter and listing it in `createAds`. */
export type RewardedPlacement = 'hint' | 'continue' | 'archive';
export type InterstitialPlacement = 'between-levels';

export interface AdsAdapter {
  /** `none` never shows anything: rewards are simply given, and the UI drops its "watch" wording. */
  readonly kind: 'none' | 'ads';
  init(): Promise<void>;
  /** Resolves true only when the player earned the reward. Must never reject. */
  showRewarded(placement: RewardedPlacement): Promise<boolean>;
  /** Resolves when play can go on, whether or not an ad was shown. Must never reject. */
  showInterstitial(placement: InterstitialPlacement): Promise<void>;
  /** Portals want to know when the player is actually playing. */
  gameplayStart(): void;
  gameplayStop(): void;
  /** The portal has its own mute button, and it wins over the player's setting. Calls back at once and on every change. */
  onMute?(cb: (muted: boolean) => void): void;
}

/** On a game portal: new players go straight into play, and shared text carries no link. */
export const onPortal = (kind = import.meta.env.VITE_ADS ?? '') => kind.startsWith('crazygames');

export class NoAds implements AdsAdapter {
  readonly kind = 'none';
  async init(): Promise<void> {}
  async showRewarded(): Promise<boolean> {
    return true;
  }
  async showInterstitial(): Promise<void> {}
  gameplayStart(): void {}
  gameplayStop(): void {}
}

export interface MockLabels {
  title: string;
  body: string;
  reward: string;
  skip: string;
  close: string;
}

export async function createAds(kind: string, labels: () => MockLabels): Promise<AdsAdapter> {
  let ads: AdsAdapter = new NoAds();
  if (kind === 'mock') ads = new (await import('./mock-ads.ts')).MockAds(labels);
  if (onPortal(kind)) ads = new (await import('./crazygames.ts')).CrazyGamesAds(kind === 'crazygames');
  // >>> New platform? Add it here, for example: if (kind === 'admob') ads = new (await import('./admob.ts')).AdMobAds();
  try {
    await ads.init();
    return ads;
  } catch (e) {
    // A blocked or offline SDK must never stop the game.
    console.warn('[ads] init failed, running without ads', e);
    return new NoAds();
  }
}
