import { defineConfig } from 'vitest/config';

// base './' makes the build work from any sub path: itch.io iframes, CrazyGames, Capacitor.
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
});
