import type { AdsAdapter } from './ads.ts';

/** The parts of the CrazyGames HTML5 SDK v3 that piqi-niqi uses. https://docs.crazygames.com/sdk/game/ */
interface CrazySdk {
  init(): Promise<void>;
  ad: { requestAd(type: 'midgame' | 'rewarded', cb: { adStarted?(): void; adFinished?(): void; adError?(e: unknown): void }): void };
  game: {
    gameplayStart(): void;
    gameplayStop(): void;
    settings?: { muteAudio?: boolean };
    addSettingsChangeListener?(cb: (s: { muteAudio?: boolean }) => void): void;
  };
}

const SRC = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

/**
 * CrazyGames launches in two steps. In Basic Launch every ad request fails, so that build (`withAds` false) never asks:
 * rewards are simply given. Full Launch uses the build with ads.
 */
export class CrazyGamesAds implements AdsAdapter {
  readonly kind: 'none' | 'ads';
  private sdk!: CrazySdk;

  constructor(withAds: boolean) {
    this.kind = withAds ? 'ads' : 'none';
  }

  async init(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SRC;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('CrazyGames SDK did not load'));
      setTimeout(() => reject(new Error('CrazyGames SDK timed out')), 6000);
      document.head.append(s);
    });
    this.sdk = (window as unknown as { CrazyGames: { SDK: CrazySdk } }).CrazyGames.SDK;
    await this.sdk.init();
  }

  private request(type: 'midgame' | 'rewarded'): Promise<boolean> {
    return new Promise((resolve) => {
      this.sdk.ad.requestAd(type, { adFinished: () => resolve(true), adError: () => resolve(false) });
    });
  }

  async showRewarded(): Promise<boolean> {
    return this.kind === 'none' || this.request('rewarded');
  }
  async showInterstitial(): Promise<void> {
    if (this.kind === 'ads') await this.request('midgame');
  }
  gameplayStart(): void {
    this.sdk.game.gameplayStart();
  }
  gameplayStop(): void {
    this.sdk.game.gameplayStop();
  }
  onMute(cb: (muted: boolean) => void): void {
    const { game } = this.sdk;
    cb(!!game.settings?.muteAudio);
    game.addSettingsChangeListener?.((s) => cb(!!s.muteAudio));
  }
}
