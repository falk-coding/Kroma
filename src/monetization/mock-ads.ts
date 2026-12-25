import type { AdsAdapter, MockLabels } from './ads.ts';

const SECONDS = 3;

/** Stand-in for a real network. Used by `npm run dev` and `npm run build:demo`. */
export class MockAds implements AdsAdapter {
  readonly kind = 'ads';
  private labels: () => MockLabels;
  constructor(labels: () => MockLabels) {
    this.labels = labels;
  }
  async init(): Promise<void> {}
  showRewarded(): Promise<boolean> {
    return this.play(true);
  }
  async showInterstitial(): Promise<void> {
    await this.play(false);
  }
  gameplayStart(): void {}
  gameplayStop(): void {}

  private play(rewarded: boolean): Promise<boolean> {
    const l = this.labels();
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'mock-ad';
      const h = document.createElement('h2');
      h.textContent = l.title;
      const p = document.createElement('p');
      p.textContent = l.body;
      const bar = document.createElement('div');
      bar.className = 'mock-ad-bar';
      bar.append(document.createElement('i'));
      bar.style.setProperty('--ad-time', `${SECONDS}s`);
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = l.skip;
      b.disabled = !rewarded;
      let done = false;
      const timer = setTimeout(() => {
        done = true;
        b.disabled = false;
        b.textContent = rewarded ? l.reward : l.close;
        b.classList.add('primary');
      }, SECONDS * 1000);
      const finish = () => {
        clearTimeout(timer);
        d.close();
        d.remove();
        resolve(done);
      };
      b.onclick = finish;
      d.addEventListener('cancel', (e) => {
        e.preventDefault();
        if (rewarded || done) finish();
      });
      d.append(h, p, bar, b);
      document.body.append(d);
      d.showModal();
    });
  }
}
