# piqi-niqi

Mysigt logikpussel om färg och form. En sten i varje rad, kolumn och fält, och inga stenar får röra varandra.
TypeScript, Vite och Canvas. Inga ramverk, inga bild- eller ljudfiler. Svenska och engelska.

Regler och designval: [GAME_DESIGN.md](GAME_DESIGN.md). Historik: [CHANGELOG.md](CHANGELOG.md).

## Kom igång

```bash
npm install
npm run dev          # låtsasannonser och låtsasköp påslagna
npm test             # enhetstester
npm run build        # skarpt bygge till dist/
```

| Kommando | Annonser | Pro | Används till |
|---|---|---|---|
| `npm run build` | Inga. Belöningar ges direkt | Dolt tills butiken är inkopplad | itch.io, egen sajt |
| `npm run build:crazygames` | Inga. Belöningar ges direkt | Dolt | CrazyGames, Basic Launch |
| `npm run build:crazygames-full` | CrazyGames SDK | Dolt | CrazyGames, Full Launch |
| `npm run build:demo` | Låtsas | Låtsas | Visa och testa flödet |

`npm run e2e` spelar igenom demobygget i en riktig webbläsare (kräver Playwright, kör `build:demo` först).
`npm run bake` bakar om Resans 500 banor (cirka en minut). Gör det inte efter lansering: spelarnas sparade banor pekar på bannummer.

## Kodens delar

| Mapp | Ansvar |
|---|---|
| `src/game/` | Regler, lösare, generator, ledtrådar, Daily, progression. Vet inget om skärm eller ljud |
| `src/render/` | Bräde, stenar, partiklar, titelskärm, teman |
| `src/audio/` | Allt ljud, syntetiserat |
| `src/ui/` | Skärmar, dialoger, texter (`i18n.ts`) |
| `src/monetization/` | Annonser, annonsregler, Pro |

**Ändra inte** `generator.ts`, `rng.ts` eller seed-texten i `daily.ts` efter lansering. Då får spelare med olika versioner olika
dagspussel. Ett test slår larm om det händer.

## Publicera

### itch.io
1. `npm run build`
2. `cd dist && zip -r ../piqi-niqi.zip .` (`index.html` ska ligga överst i zip-filen)
3. Nytt projekt → *Kind of project: HTML* → ladda upp → bocka i *This file will be played in the browser*.
4. Storlek 1000×720, bocka i *Mobile friendly* och *Fullscreen button*.

### CrazyGames
1. `npm run build:crazygames` till Basic Launch, där reklam är avstängd. `npm run build:crazygames-full` när de bjuder in till Full Launch.
2. Ladda upp innehållet i `dist/` i [utvecklarportalen](https://developer.crazygames.com/) och testa i deras QA-verktyg.

SDK:n finns i `src/monetization/crazygames.ts`. Den är skriven efter dokumentationen för v3 men **inte körd mot deras miljö**.
Portalen tillåter normalt inte egna betallänkar, därför är Pro dolt i det bygget.

### Mobilapp (Capacitor)
```bash
npm i @capacitor/core && npm i -D @capacitor/cli
npx cap init piqi-niqi se.ijoli.piqiniqi --web-dir dist
npm i @capacitor/ios @capacitor/android
npm run build && npx cap add ios && npx cap add android && npx cap sync
npx cap open ios
```
iOS kräver en Mac med Xcode. Vid varje ny version: `npm run build && npx cap sync`.

## Koppla in riktiga annonser

Spelet känner bara till gränssnittet `AdsAdapter` i `src/monetization/ads.ts`. En ny plattform är tre steg:

1. Skriv en adapter. AdMob via `@capacitor-community/admob`, spara som `src/monetization/admob.ts`:

   ```ts
   import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
   import type { AdsAdapter } from './ads.ts';

   const REWARDED = 'ca-app-pub-xxx/rewarded';
   const INTERSTITIAL = 'ca-app-pub-xxx/interstitial';

   export class AdMobAds implements AdsAdapter {
     readonly kind = 'ads';
     async init() {
       await AdMob.initialize();
     }
     async showRewarded() {
       let earned = false;
       const sub = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true));
       try {
         await AdMob.prepareRewardVideoAd({ adId: REWARDED });
         await AdMob.showRewardVideoAd();
         return earned;
       } catch {
         return false;
       } finally {
         await sub.remove();
       }
     }
     async showInterstitial() {
       try {
         await AdMob.prepareInterstitial({ adId: INTERSTITIAL });
         await AdMob.showInterstitial();
       } catch { /* spelet går vidare utan annons */ }
     }
     gameplayStart() {}
     gameplayStop() {}
   }
   ```
   Koden är ett otestat utgångsläge. Kontrollera mot pluginets dokumentation och lägg till samtycke (UMP och ATT) före lansering i EU.
2. Lägg till en rad vid `>>> New platform?` i `createAds`.
3. Sätt `VITE_ADS=admob` i `.env.production`.

**När annonser visas** styrs på ett ställe, `src/monetization/policy.ts`: tidigast efter 6 lösta pussel, minst 3 pussel och
4 minuter emellan, aldrig för Pro. Belönade annonser: ledtråd, extra liv, arkivpussel.

## Koppla in betalning

`EntitlementService` (`src/monetization/entitlements.ts`) avgör om spelaren har Pro. Butiken bakom är utbytbar.

### Lemon Squeezy (inbyggt)
1. Skapa en produkt med engångspris och slå på *License keys*.
2. Fyll i `.env.production`:
   ```
   VITE_SHOP=lemonsqueezy
   VITE_CHECKOUT_URL=https://DINBUTIK.lemonsqueezy.com/buy/...
   VITE_LS_PRODUCT_ID=12345
   ```
3. `npm run build`. Köparen får en nyckel via mejl och skriver in den i spelet.

Gör ett testköp först: flödet är enhetstestat men inte kört mot en riktig butik.

### Stripe
Stripe skickar inga licensnycklar. Du behöver en liten serverfunktion som tar emot webhooken `checkout.session.completed`, skapar en
nyckel och svarar på om en nyckel gäller. Skriv sedan en `Shop` där `buy()` öppnar din Payment Link och `redeem()` frågar funktionen.
Lägg aldrig Stripes hemliga nyckel i spelet.

### App Store och Google Play
Digitalt innehåll i appar säljs normalt via butikens eget köp. Skriv en `Shop` ovanpå till exempel RevenueCat där `buy()` returnerar
en licens direkt.

### Bra att veta
- Pro sparas i webbläsaren. Den som kan öppna utvecklarverktygen kan låsa upp gratis. Det är en rimlig nivå för ett spel i den här
  prisklassen, men inte ett kopieringsskydd.
- Framsteg sparas också lokalt och följer inte med mellan enheter.

## Rättigheter
Koden saknar öppen licens (`UNLICENSED`): alla rättigheter förbehållna. Typsnitten Titan One och Grandstander har SIL Open Font License.
