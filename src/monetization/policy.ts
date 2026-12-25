export interface AdState {
  /** Puzzles solved in total. */
  solved: number;
  solvedSinceAd: number;
  lastAdAt: number;
}

export const newAdState = (): AdState => ({ solved: 0, solvedSinceAd: 0, lastAdAt: 0 });

export const POLICY = { graceSolves: 6, minSolvesBetween: 3, cooldownMs: 4 * 60_000 };

/** Interstitials are asked for only when leaving a solved puzzle, so never in the middle of one. */
export function mayShowInterstitial(s: AdState, now: number, adFree: boolean): boolean {
  return (
    !adFree &&
    s.solved >= POLICY.graceSolves &&
    s.solvedSinceAd >= POLICY.minSolvesBetween &&
    now - s.lastAdAt >= POLICY.cooldownMs
  );
}

export function onSolved(s: AdState): void {
  s.solved++;
  s.solvedSinceAd++;
}

/** A rewarded ad counts too: nobody should get two ads back to back. */
export function onAdShown(s: AdState, now: number): void {
  s.solvedSinceAd = 0;
  s.lastAdAt = now;
}
