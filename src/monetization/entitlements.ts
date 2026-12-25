import { load, save } from '../storage/store.ts';

export interface License {
  key: string;
  /** Activation id from the shop, if it has one. */
  instance?: string;
  since: number;
}

/** How a build sells Pro. Swap this for App Store / Play Billing in a native build. */
export interface Shop {
  /** null = Pro is not for sale in this build, and the UI hides it. */
  readonly kind: 'mock' | 'link' | null;
  /** Start a purchase. Resolves with a licence when it completes inside the game, else null. */
  buy(): Promise<License | null>;
  /** Check a licence key the player typed in. */
  redeem(key: string): Promise<License | null>;
}

/** Development: buys instantly, any key of 8+ characters works. */
export const mockShop: Shop = {
  kind: 'mock',
  buy: async () => ({ key: 'DEV-PURCHASE', since: Date.now() }),
  redeem: async (key) => (key.trim().length >= 8 ? { key: key.trim(), since: Date.now() } : null),
};

export const closedShop: Shop = { kind: null, buy: async () => null, redeem: async () => null };

/**
 * Lemon Squeezy: opens the hosted checkout, the buyer gets a licence key by mail and types it in.
 * The licence API is public and needs no secret. `productId` stops keys from other products.
 */
export function lemonSqueezyShop(checkoutUrl: string, productId: string): Shop {
  return {
    kind: 'link',
    async buy() {
      window.open(checkoutUrl, '_blank', 'noopener');
      return null;
    },
    async redeem(key) {
      const r = await fetch('https://api.lemonsqueezy.com/v1/licenses/activate', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({ license_key: key.trim(), instance_name: 'piqi-niqi' }),
      });
      const j = (await r.json()) as { activated?: boolean; instance?: { id: string }; meta?: { product_id: number } };
      if (!j.activated || String(j.meta?.product_id) !== productId) return null;
      return { key: key.trim(), instance: j.instance?.id, since: Date.now() };
    },
  };
}

export function createShop(env: { VITE_SHOP?: string; VITE_CHECKOUT_URL?: string; VITE_LS_PRODUCT_ID?: string }): Shop {
  if (env.VITE_SHOP === 'mock') return mockShop;
  if (env.VITE_SHOP === 'lemonsqueezy' && env.VITE_CHECKOUT_URL && env.VITE_LS_PRODUCT_ID)
    return lemonSqueezyShop(env.VITE_CHECKOUT_URL, env.VITE_LS_PRODUCT_ID);
  return closedShop;
}

/** Single source of truth for "is this player Pro?". */
export class EntitlementService {
  private state: { license: License | null };
  private listeners = new Set<() => void>();
  readonly shop: Shop;

  constructor(shop: Shop) {
    this.shop = shop;
    this.state = load('entitlement', { license: null as License | null });
  }

  get isPro(): boolean {
    return this.state.license !== null;
  }
  get canBuy(): boolean {
    return this.shop.kind !== null && !this.isPro;
  }

  async buy(): Promise<boolean> {
    return this.grant(await this.shop.buy());
  }
  async redeem(key: string): Promise<boolean> {
    return this.grant(await this.shop.redeem(key));
  }
  /** Drop Pro on this device (refund, or testing). */
  revoke(): void {
    this.set(null);
  }
  onChange(fn: () => void): void {
    this.listeners.add(fn);
  }

  private grant(l: License | null): boolean {
    if (l) this.set(l);
    return l !== null;
  }
  private set(license: License | null): void {
    this.state = { license };
    save('entitlement', this.state);
    this.listeners.forEach((f) => f());
  }
}
