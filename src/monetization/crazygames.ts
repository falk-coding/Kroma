import type { AdsAdapter } from './ads.ts';

/** The parts of the CrazyGames HTML5 SDK v3 that piqi-niqi uses. https://docs.crazygames.com/sdk/html5-v3/ */
interface CrazySdk {
  init(): Promise<void>;
  ad: { requestAd(type: 'midgame' | 'rewarded', cb: { adStarted?(): void; adFinished?(): void; adError?(e: unknown): void }): void };
  game: { gameplayStart(): void; gameplayStop(): void };
}

const SRC = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

export class CrazyGamesAds implements AdsAdapter {
  readonly kind = 'ads';
  private sdk!: CrazySdk;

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

  showRewarded(): Promise<boolean> {
    return this.request('rewarded');
  }
  async showInterstitial(): Promise<void> {
    await this.request('midgame');
  }
  gameplayStart(): void {
    this.sdk.game.gameplayStart();
  }
  gameplayStop(): void {
    this.sdk.game.gameplayStop();
  }
}
