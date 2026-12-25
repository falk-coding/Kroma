import { newProgress, START_HINTS, type Progress } from '../game/progress.ts';
import { createAds, type AdsAdapter, type RewardedPlacement } from '../monetization/ads.ts';
import { createShop, EntitlementService } from '../monetization/entitlements.ts';
import { mayShowInterstitial, newAdState, onAdShown, onSolved, type AdState } from '../monetization/policy.ts';
import { applyTheme, isUnlocked, themeById, THEMES, type Theme, type ThemeId } from '../render/themes.ts';
import { Sound } from '../audio/sound.ts';
import { load, save } from '../storage/store.ts';
import { toast } from './dom.ts';
import { detectLang, setLang, t, type Lang } from './i18n.ts';
import { titleScreen } from './title.ts';

export interface Settings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
  autoCross: boolean;
  bold: boolean;
  lang: Lang | '';
  theme: ThemeId | '';
  tool: 'stone' | 'cross';
}

export interface Screen {
  el: HTMLElement;
  destroy?(): void;
  /** Settings changed while this screen is showing. */
  refresh?(): void;
  /** The tab was hidden or the app went to the background. */
  onHide?(): void;
}

export class App {
  readonly root: HTMLElement;
  readonly progress: Progress = load('progress', newProgress());
  readonly settings: Settings;
  readonly sound = new Sound();
  readonly pro: EntitlementService;
  ads!: AdsAdapter;
  private adState: AdState = load('ads', newAdState());
  private screen: Screen | null = null;
  private make: (() => Screen) | null = null;

  static async start(root: HTMLElement): Promise<void> {
    const app = new App(root);
    app.ads = await createAds(import.meta.env.VITE_ADS ?? 'none', () => ({
      title: t.adTitle, body: t.adBody, reward: t.adReward, skip: t.adSkip, close: t.adClose,
    }));
    app.home();
  }

  private constructor(root: HTMLElement) {
    this.root = root;
    this.settings = load<Settings>('settings', {
      sound: true, music: false, haptics: true, autoCross: true, bold: false, lang: '', theme: '', tool: 'stone',
    });
    if (!Number.isFinite(this.progress.hintTokens)) this.progress.hintTokens = START_HINTS;
    this.pro = new EntitlementService(createShop(import.meta.env));
    this.pro.onChange(() => this.applySettings());
    setLang(this.settings.lang || detectLang());
    this.applySettings();
    const wake = () => this.sound.unlock();
    addEventListener('pointerdown', wake, { capture: true });
    addEventListener('keydown', wake, { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.screen?.onHide?.();
        this.sound.suspend();
      } else this.sound.unlock();
    });
    addEventListener('pagehide', () => this.screen?.onHide?.());
  }

  get theme(): Theme {
    const wanted = themeById(this.settings.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'skiffer' : 'keramik'));
    return this.has(wanted) ? wanted : THEMES[0];
  }

  has(theme: Theme): boolean {
    return isUnlocked(theme, { levels: this.progress.stars.length, bestStreak: this.progress.daily.streak.best, pro: this.pro.isPro });
  }

  /** Persist settings and push them to everything that listens. */
  applySettings(): void {
    save('settings', this.settings);
    applyTheme(this.theme);
    this.sound.enabled = this.settings.sound;
    this.sound.setMusic(this.settings.music);
    this.screen?.refresh?.();
  }

  changeLang(l: Lang): void {
    this.settings.lang = l;
    setLang(l);
    this.applySettings();
    this.reload();
  }

  saveProgress(): void {
    save('progress', this.progress);
  }

  go(make: () => Screen): void {
    this.make = make;
    this.reload();
  }
  reload(): void {
    this.screen?.destroy?.();
    this.screen = this.make!();
    this.root.replaceChildren(this.screen.el);
    scrollTo(0, 0);
  }
  home(): void {
    this.go(() => titleScreen(this));
  }

  buzz(pattern: number | number[]): void {
    if (this.settings.haptics) navigator.vibrate?.(pattern);
  }

  /** The one place where rewarded ads are asked for. */
  async reward(placement: RewardedPlacement): Promise<boolean> {
    if (this.pro.isPro) return true;
    this.sound.suspend();
    const ok = await this.ads.showRewarded(placement).catch(() => false);
    this.sound.unlock();
    if (!ok) toast(t.adFail);
    else if (this.ads.kind === 'ads') this.adShown();
    return ok;
  }

  /** The one place where interstitials are asked for: on the way from a solved puzzle to the next. */
  async betweenLevels(): Promise<void> {
    if (this.ads.kind !== 'ads' || !mayShowInterstitial(this.adState, Date.now(), this.pro.isPro)) return;
    this.sound.suspend();
    await this.ads.showInterstitial('between-levels').catch(() => {});
    this.sound.unlock();
    this.adShown();
  }

  countSolve(): void {
    onSolved(this.adState);
    save('ads', this.adState);
  }

  private adShown(): void {
    onAdShown(this.adState, Date.now());
    save('ads', this.adState);
  }
}
