# piqi-niqi – speldesign

En sten i varje rad, varje kolumn och varje fält. Inga stenar får röra varandra.

## Regler (exakta)
Brädet är N×N rutor (4–9), uppdelat i N sammanhängande **fält**. Varje fält har en egen färg **och** en egen form.

1. Varje **rad** ska ha exakt en sten.
2. Varje **kolumn** ska ha exakt en sten.
3. Varje **fält** ska ha exakt en sten. Stenen får fältets form.
4. Två stenar får **aldrig ligga intill varandra**, inte heller diagonalt.

Banan är löst när N stenar ligger på brädet utan regelbrott.

### Varför den här varianten?
"En av varje form per rad" (latinsk kvadrat) kräver att man väljer *vilken* form på varje ruta: fler tryck, mer brus och
svårläst på mobil. Med en sten per fält blir varje beslut binärt (sten eller inte), vilket ger flyt med en tumme. Formen följer
fältet, så färg är aldrig den enda ledtråden.

## Bärande idé: lerplattor
Varje tom ruta är en upphöjd platta i fältets färg. Kryssar man den trycks den ned. Lägger man en sten ligger den kvar som glaserad
keramik i fältets form. Man ser direkt vad som är öppet, uteslutet och klart, utan symboler i varje ruta.

Inställningen **Visa former** trycker fältets form i varje öppen ruta, för den som inte kan gå på färg.

## Lösbar utan gissning
Två oberoende kontroller på varje bana:

- **Räknaren** (`solver.ts`): backtracking med bitmasker som stannar vid två lösningar. Måste ge exakt 1.
- **Logikern** (`logic.ts`): löser banan med enbart mänskliga tekniker. Går det inte, kastas banan.

| Nivå | Teknik | Exempel |
|---|---|---|
| 1 | Ensam ruta | Bara en möjlig ruta kvar i en rad, kolumn eller ett fält |
| 2 | Låst linje | Ett fält ryms bara i en rad → kryssa resten av raden |
| 2 | Blockering (≤3 rutor) | En sten här skulle ta alla platser för ett fält |
| 3 | Par | Två fält delar på två rader. Även blockering av 4+ rutor |
| 4 | Grupper | Tre eller fler fält delar på lika många rader |

Svårighet = högsta nivå som krävs + viktad summa av alla steg. Ledtrådarna använder samma logiker, så en ledtråd kan alltid
förklara *varför*.

## Generator
1. Slumpa en giltig stenplacering. 2. Väx fält från stenarna. 3. Finns en alternativ lösning: flytta en av dess rutor till ett
grannfält (då faller just den lösningen) och räkna om. 4. Kontrollera med logikern och svårighetsmålet.
Allt styrs av en heltals-PRNG, så samma seed ger samma bana på alla enheter.

## Spellägen
| | Resan | Dagens | Zen |
|---|---|---|---|
| Banor | 500 förbakade, sedan svåra bräden vridna och speglade till 2600, sedan oändligt via seed | En per datum, svårare mot helgen | Valfri storlek 5–9 och svårighet |
| Liv | 3 | 3 | Inga |
| Tid | Mäts, pressar aldrig | Mäts, kan delas | Mäts inte |
| Fel sten | Kostar ett liv om den är *logiskt* fel | Samma | Ligger kvar, krockar markeras |

En sten som syns krocka med en annan studsar bara tillbaka: feltryck kostar aldrig liv. Banorna 1 och 2 kostar aldrig liv.

**Stjärnor:** 3 utan fel och ledtrådar, minus en för varje, lägst 1.

## Svårighetsgrad 1–10
Varje slutledning ger poäng efter hur svår den är (1, 3, 8 eller 14). Summan översätts till 1–10 i `difficulty()` och visas vid brädets
övre hörn. Bana 1–200 klättrar från 1 till 9. Bana 201–500 går i vågor om tio: stigning, en lugnare 8×8, brantare stigning och en topp på 10×10.

## Inmatning
- Ett tryck kryssar rutan, ett till tar bort krysset. **Dubbeltryck lägger en sten.** Långtryck eller högerklick gör samma sak.
- Krysset kommer direkt, utan väntan på ett eventuellt andra tryck. Kommer det byts krysset mot stenen, och Ångra backar båda på en gång.
- Dra för att kryssa flera rutor.
- **Inga automatiska kryss.** Spelaren kryssar själv, det är halva spelet. Bara medan en ledtråd visas syns det stenarna utesluter,
  annars går "bara en ruta kvar" inte att förstå.
- Tangentbord: pilar, Mellanslag/Enter = sten, X = kryss, Z = ångra, H = ledtråd, Esc = paus.

## Handledning
Bana 1 (4×4): ett finger dubbeltrycker på nästa ruta och tre små bilder visar reglerna. Bana 2 öppnar med rutor som måste uteslutas:
fingret trycker en gång för kryss och två för sten. Inga ord.

## Ekonomi
- 5 ledtrådar från start, +1 var femte ny bana i Resan. Slut → se en annons för en till.
- Annons mellan banor: tidigast efter 6 lösta banor, minst 3 banor och 4 minuter emellan. Aldrig mitt i ett pussel.
- **piqi-niqi Pro:** inga annonser, obegränsade ledtrådar, alla teman, hela arkivet.

## Utseende
Leksaksklossar i keramik på mättad bakgrund: tjocka knappar som sjunker när man trycker, stenar och logga med gräddvit kant.
Ikoner före ord. En text får vara kvar bara om bilden inte räcker, och då högst en kort mening. Längre texter finns endast för
skärmläsare. Typsnitt: Titan One (rubriker, knappar, siffror) och Grandstander (korta meningar), båda OFL.

| Tema | Former | Låses upp |
|---|---|---|
| Keramik (ljust) | Geometri | Från start |
| Skiffer (mörkt) | Geometri | Från start |
| Jul, snöfall | Gran, julkula, klapp, pepparkaka … | Från start |
| Under ytan, bubblor och solstrålar | Fisk, krabba, val, sköldpadda … | 10 banor i Resan |
| Botanik | Växter | 25 banor |
| Lava (mörkt), glöd | Eldslåga, vulkan, ädelsten, drakägg … | 40 banor |
| Godis, strössel | Glass, munk, klubba, karamell … | 60 banor |
| Galax (mörkt), stjärnhimmel | Planet, raket, tefat, rymdvarelse … | 7 dagars svit |

Varje motivtema har egna tio former och en levande bakgrund. Bakgrunden är lugn, ligger aldrig över brädet och står still när
systemet ber om mindre rörelse.

Mörkt läge är gratis eftersom det är en tillgänglighetsfråga, inte en belöning.

## Ljud
Allt syntas i Web Audio, i D-moll. Musiken är släkt med Skarv: en andande matta, vind och glesa klockor, men med ljusare
mellanregister så att den hörs i en telefonhögtalare.

- **Filtersvep:** ett lågpassfilter styrs av två långsamma LFO:er (cirka 48 och 150 sekunder). En tredje böjer farten på den första, så
  svepet vandrar i stället för att upprepa sig. Filtret öppnas också lite när brädet fylls.
- **Ackord:** samma följd som i Skarv, Dm7 – B♭ – F – C6, en oktav lägre. Byte var 12:e sekund, en stämma i taget, över en bas på D och A.
- **Ton:** mjuka, filtade toner utan ljusa övertoner, med en svag oktav ovanför så att de hörs i en telefonhögtalare.
- **Effekter i ackordet:** tonerna när man lägger en sten, kryssar eller får en ledtråd tas ur ackordet som spelas just då
  (`src/audio/harmony.ts`). Stenarna klättrar uppåt när brädet fylls. Vid vinst går musiken hem till Dm7 och slutackordet är samma ackord.
