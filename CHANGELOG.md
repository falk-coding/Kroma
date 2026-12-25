# Ändringslogg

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
