# Ändringslogg

## 1.7.1 – 2026-12-25

- CrazyGames i två byggen: `build:crazygames` för Basic Launch (utan reklam, ledtrådar är fria) och `build:crazygames-full` för Full Launch
- Portalens ljud av-knapp går före spelets inställning, nya spelare hamnar direkt på bana 1 och delad text saknar länk
- Rättat: sidan gick att rulla en pixel, och vinstrutan låg över brädets nederkant på låga stående skärmar
- `scripts/smoke-crazygames.mjs` spelar båda byggena i en ram mot en låtsas-SDK, i portalens fönsterstorlekar

## 1.7.0 – 2026-12-25

- **Fem nya teman: Jul, Under ytan, Lava, Godis och Galax.** Egna former och levande bakgrund (snö, bubblor, glöd, strössel, stjärnor)
- Pastell, Lino och Midvinter är borttagna. Den som hade ett av dem får Godis, Lava eller Jul

## 1.6.0 – 2026-12-25

- **Inga automatiska kryss.** Du kryssar själv, och inställningen är borta. Medan en ledtråd visas syns det stenarna utesluter
- Framsteg som sparats under det gamla namnet följer med

## 1.5.0 – 2026-12-25

- **Spelet heter nu piqi-niqi** (gemener och bindestreck). Det förra namnet var upptaget i App Store
- Ny ordbild på titelskärmen: nio lerplattor som går att spela på
- App-id `se.ijoli.piqiniqi`. Ny nyckel för sparat läge och för dagens pussel: gjort före lansering, ändra aldrig mer

## 1.4.0 – 2026-12-25

- **300 nya, svårare banor** (201–500) i vågor: stigning, en lugnare bana och ett 10×10-bräde var tionde bana
- Banorna tar fortfarande aldrig slut: därefter kommer de svåra brädena vridna och speglade, sedan nya från bannumret
- **Svårighetsgrad 1–10** med en chilifrukt vid brädets övre hörn, i alla spellägen
- En tionde färg och form i varje tema

## 1.3.2 – 2026-12-25

- Ackorden från Skarv (Dm7 – B♭ – F – C6), en oktav lägre
- Mjukare och lägre toner när man lägger, kryssar, får en ledtråd och vinner

## 1.3.1 – 2026-12-25

- Hälften så snabba filtersvep och dovare klang i både musik och effekter

## 1.3.0 – 2026-12-25

- **Musik:** långsamma, vandrande filtersvep, ackord som byts över tid och stämmor som rör sig i sidled
- **Ljud i skala:** stenar, kryss, ledtråd och vinst spelar toner ur ackordet som ligger just då. Stenarna klättrar mot slutet av banan

## 1.2.0 – 2026-12-25

- **Ett tryck kryssar, dubbeltryck lägger stenen.** Verktygsväljaren är borta. Långtryck och högerklick lägger också en sten
- Ett finger på brädet visar trycken på bana 1 och 2, och de finns med under Regler
- Ett tryck nära en rutas kant räknas inte längre som ett drag

## 1.1.0 – 2026-12-25

Efter första speltestet.

- **Ljud:** startar nu när fingret lyfts i stället för när det sätts ned, startar om sig självt om det fastnat och ska höras även
  med iPhonens ljudlös-knapp på. Följden är att spelet kan pausa musik från andra appar. Felet gick inte att återskapa i Chromium
- **Musik** i samma anda som Skarv, på från start. Högtalarknapp på titelskärmen
- **Utseende:** nytt typsnitt, mättade bakgrunder, tjocka knappar, ikoner i stället för meningar
- **Brädet:** hela rutan bär färgen, ingen symbol i tomma rutor. Uteslutna rutor trycks ned
- **Kryss:** stort eget verktyg bredvid stenen, och bana 2 lär ut det
- Rensa ligger i pausmenyn

## 1.0.0 – 2026-12-25

Första kompletta versionen.

- Spelkärna med unik-lösare, logiklösare och deterministisk generator (4×4 till 9×9)
- Resan (200 banor och sedan oändligt), Dagens med svit och arkiv, Zen
- Ledtrådar som visar varför, handledning utan ord, ångra, kryss med drag, långtryck och högerklick
- Sex teman, två formuppsättningar, syntetiserat ljud och generativ musik
- Annonser och Pro bakom utbytbara gränssnitt
- Svenska och engelska, tangentbord, skärmläsartexter, reducerad rörelse

### Val under vägen
- **Regelvariant:** en sten per rad, kolumn och fält i stället för latinsk kvadrat. Motivering i GAME_DESIGN.md.
- **Ingen Web Worker för generatorn.** Mätt: vanligen under 20 ms, värst 245 ms för svåraste 9×9 på utvecklingsmaskinen.
- **Banor förbakas** i stället för att skapas i farten, så att svårighetskurvan går att balansera och testa.
- **Synliga krockar kostar aldrig liv.** Ett feltryck på mobilen ska inte straffas, bara ett feltänk.
- **Skarpt bygge har inga annonser som standard.** Låtsasannonser får inte råka publiceras.
- **Egna `.ts`-ändelser i importer** gör att Node kan köra spelkärnan direkt i skript, utan byggsteg.
