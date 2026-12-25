# Kroma – speldesign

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

## Bärande idé: fröet
Varje tom ruta visar fältets form som ett litet **frö** nedtryckt i leran. När man lägger en sten växer fröet till en glaserad
keramikbricka. När rutan utesluts ersätts fröet av ett kryss. Fröna gör brädet läsbart helt utan färgseende.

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
| Banor | 200 förbakade i 10 kapitel, sedan oändligt via seed | En per datum, svårare mot helgen | Valfri storlek 5–9 och svårighet |
| Liv | 3 | 3 | Inga |
| Tid | Mäts, pressar aldrig | Mäts, kan delas | Mäts inte |
| Fel sten | Kostar ett liv om den är *logiskt* fel | Samma | Ligger kvar, krockar markeras |

En sten som syns krocka med en annan studsar bara tillbaka: feltryck kostar aldrig liv. Banorna 1 och 2 kostar aldrig liv.

**Stjärnor:** 3 utan fel och ledtrådar, minus en för varje, lägst 1.

## Inmatning
- Verktyg **Sten** eller **Kryss**. Högerklick eller långtryck gör det andra verktygets handling.
- Dra för att kryssa flera rutor. Dubbeltryck lägger alltid en sten.
- **Autokryss** (på från start): en lagd sten sveper ut kryss över allt den utesluter. Det sparar rutinarbete och är
  samtidigt själva handledningen, eftersom reglerna syns i rörelsen.
- Tangentbord: pilar, Mellanslag/Enter = sten, X = kryss, Z = ångra, H = ledtråd, Esc = paus.

## Handledning
Bana 1 (4×4): en puls visar nästa logiska ruta. Bana 2: pulsen kommer först efter några sekunders stillhet. Tre små bilder
visar reglerna. Inga ord.

## Ekonomi
- 5 ledtrådar från start, +1 var femte ny bana i Resan. Slut → se en annons för en till.
- Annons mellan banor: tidigast efter 6 lösta banor, minst 3 banor och 4 minuter emellan. Aldrig mitt i ett pussel.
- **Kroma Pro:** inga annonser, obegränsade ledtrådar, alla teman, hela arkivet.

## Utseende
Utgångspunkt: svensk bruksgods-keramik från 50-talet. Koboltblått, bladgrönt och senap i blank glasyr på matt, havrefärgat papper.
Loggan är byggd av samma stenar som spelet och går att spela på. Allt annat hålls lugnt.
Typsnitt: Familjen Grotesk (svenskritat, OFL).

| Tema | Former | Låses upp |
|---|---|---|
| Nordisk keramik (ljust) | Geometri | Från start |
| Skiffer (mörkt) | Geometri | Från start |
| Pastellstudio | Geometri | 10 banor i Resan |
| Botanisk | Växter | 25 banor |
| Linoleum | Geometri | 60 banor |
| Midvinter (mörkt) | Växter | 7 dagars svit |

Mörkt läge är gratis eftersom det är en tillgänglighetsfråga, inte en belöning.

## Ljud
Allt syntas i Web Audio. Varje form har en egen ton ur samma pentatoniska skala, så alla ordningar klingar ihop.
