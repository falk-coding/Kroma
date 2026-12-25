import type { UnitType } from '../game/rules.ts';

export type Lang = 'sv' | 'en';

/** Keep it short: pictures and the board do the explaining. Longer strings are only read out by screen readers. */
const sv = {
  play: 'Spela', continue: 'Fortsätt', journey: 'Banor', daily: 'Dagens', zen: 'Zen',
  level: (n: number) => `Bana ${n}`,
  streak: (n: number) => (n === 1 ? '1 dag i rad' : `${n} dagar i rad`),
  themes: 'Teman', stats: 'Statistik', settings: 'Inställningar', back: 'Tillbaka', close: 'Stäng',
  pro: 'Pro', proOn: 'Pro är på',
  proPoints: ['Ingen reklam', 'Fria ledtrådar', 'Alla teman', 'Alla gamla dagens'],
  buy: 'Köp Pro', haveKey: 'Jag har en nyckel', keyLabel: 'Nyckel', activate: 'Aktivera',
  keyBad: 'Nyckeln funkar inte', keyNet: 'Ingen kontakt. Försök igen.', revoke: 'Ta bort Pro',
  locked: 'låst', starsOf: (n: number) => `${n} av 3 stjärnor`,
  unlockAd: 'Se reklam och lås upp',
  size: 'Storlek', difficulty: 'Svårighet', easy: 'Lätt', medium: 'Medel', hard: 'Svår', newPuzzle: 'Nytt pussel',
  tapCross: 'Ett tryck: kryss', tapStone: 'Dubbeltryck: sten', undo: 'Ångra', clear: 'Rensa', hint: 'Ledtråd', pause: 'Paus', rules: 'Regler',
  lives: (n: number) => `${n} liv kvar`, level10: (n: number) => `Svårighet ${n} av 10`,
  restart: 'Börja om', quit: 'Till menyn', resumeGame: 'Spela vidare',
  failTitle: 'Slut på liv', reviveAd: 'Se reklam, få ett liv', revive: 'Få ett liv',
  hintsOut: 'Slut på ledtrådar', hintAd: 'Se reklam, få en ledtråd', hintFree: 'Få en ledtråd',
  adFail: 'Ingen reklam just nu. Försök snart igen.',
  won: 'Klart!', perfect: 'Perfekt!', next: 'Nästa bana', again: 'Nytt pussel', share: 'Dela', copied: 'Kopierat!', record: 'Rekord!',
  use: 'Byt tema', apply: 'Gör det', gotIt: 'Stäng ledtråden',
  sound: 'Ljud', music: 'Musik', haptics: 'Vibration', bold: 'Visa former', language: 'Språk',
  solved: 'Lösta', bestStreak: 'Längsta svit', perfects: 'Perfekta', totalTime: 'Speltid', bestTimes: 'Bästa tid',
  unlockLevels: (n: number) => `Bana ${n}`, unlockStreak: (n: number) => `${n} dagar i rad`,
  ruleLine: 'En per rad och kolumn', ruleField: 'En per färg', ruleTouch: 'Aldrig intill varandra',
  adTitle: 'Reklam', adBody: 'Här visas en riktig annons.', adReward: 'Hämta', adSkip: 'Hoppa över', adClose: 'Fortsätt spela',
  board: (n: number) => `Spelbräde ${n} gånger ${n}. Piltangenter flyttar, mellanslag lägger sten, X kryssar.`,
  cellState: { empty: 'tom', cross: 'kryss', auto: 'utesluten', locked: 'utesluten', stone: 'sten' },
  themeNames: { keramik: 'Keramik', skiffer: 'Skiffer', jul: 'Jul', hav: 'Under ytan', botanisk: 'Botanik', lava: 'Lava', godis: 'Godis', galax: 'Galax' },
  forms: {
    circle: 'cirklar', square: 'kvadrater', triangle: 'trianglar', star: 'stjärnor', plus: 'plus', heart: 'hjärtan', moon: 'månar', drop: 'droppar', hourglass: 'timglas',
    leaf: 'löv', flower: 'blommor', mushroom: 'svampar', spruce: 'granar', tulip: 'tulpaner', acorn: 'ekollon', apple: 'äpplen', sun: 'solar', clover: 'klöver', bolt: 'blixtar', carrot: 'morötter',
    bauble: 'julkulor', gift: 'julklappar', bell: 'klockor', mitten: 'vantar', snowflake: 'snöflingor', gingerbread: 'pepparkakor', candle: 'ljus', stocking: 'strumpor',
    fish: 'fiskar', starfish: 'sjöstjärnor', shell: 'snäckor', jellyfish: 'maneter', whale: 'valar', crab: 'krabbor', turtle: 'sköldpaddor', anchor: 'ankare', coral: 'koraller', bubbles: 'bubblor',
    flame: 'eldslågor', volcano: 'vulkaner', gem: 'ädelstenar', egg: 'drakägg', hammer: 'hammare', meteor: 'meteorer', bone: 'ben', crown: 'kronor', chili: 'chilifrukter', shield: 'sköldar',
    candy: 'karameller', icecream: 'glassar', donut: 'munkar', cupcake: 'muffins', popsicle: 'isglassar', cherries: 'körsbär', strawberry: 'jordgubbar', lollipop: 'klubbor', chocolate: 'chokladkakor',
    planet: 'planeter', rocket: 'raketer', sparkle: 'stjärnglimtar', ufo: 'tefat', alien: 'rymdvarelser', comet: 'kometer', satellite: 'satelliter', helmet: 'hjälmar',
  } as Record<string, string>,
  row: (n: number) => `rad ${n}`, col: (n: number) => `kolumn ${n}`, field: (f: string) => `fältet med ${f}`,
  hSingle: { region: 'Bara en ruta kvar i färgen!', row: 'Bara en ruta kvar i raden!', col: 'Bara en ruta kvar i kolumnen!' } as Record<UnitType, string>,
  hBlock: { region: 'En sten här tar alla platser för en färg.', row: 'En sten här tar alla platser i en rad.', col: 'En sten här tar alla platser i en kolumn.' } as Record<UnitType, string>,
  hFieldInLine: 'Färgen får bara plats på den här linjen. Kryssa resten av linjen.',
  hLineInField: 'Linjen har bara en färg kvar. Kryssa färgens andra rutor.',
  hFieldsShare: (n: number) => `${n} färger delar på ${n} linjer. Kryssa resten av linjerna.`,
  hLinesShare: (n: number) => `${n} linjer delar på ${n} färger. Kryssa färgernas andra rutor.`,
  hWrongStone: 'Stenen ligger fel.',
  hWrongCross: 'Fel kryss. Rutan är möjlig.',
};

export type Strings = typeof sv;

const en: Strings = {
  play: 'Play', continue: 'Continue', journey: 'Levels', daily: 'Daily', zen: 'Zen',
  level: (n) => `Level ${n}`,
  streak: (n) => (n === 1 ? '1 day streak' : `${n} day streak`),
  themes: 'Themes', stats: 'Stats', settings: 'Settings', back: 'Back', close: 'Close',
  pro: 'Pro', proOn: 'Pro is on',
  proPoints: ['No ads', 'Free hints', 'All themes', 'All past dailies'],
  buy: 'Get Pro', haveKey: 'I have a key', keyLabel: 'Key', activate: 'Activate',
  keyBad: 'That key does not work', keyNet: 'No connection. Try again.', revoke: 'Remove Pro',
  locked: 'locked', starsOf: (n) => `${n} of 3 stars`,
  unlockAd: 'Watch an ad to unlock',
  size: 'Size', difficulty: 'Difficulty', easy: 'Easy', medium: 'Medium', hard: 'Hard', newPuzzle: 'New puzzle',
  tapCross: 'One tap: cross', tapStone: 'Double tap: stone', undo: 'Undo', clear: 'Clear', hint: 'Hint', pause: 'Pause', rules: 'Rules',
  lives: (n) => (n === 1 ? '1 life left' : `${n} lives left`), level10: (n) => `Difficulty ${n} of 10`,
  restart: 'Start over', quit: 'Main menu', resumeGame: 'Keep playing',
  failTitle: 'Out of lives', reviveAd: 'Watch an ad, get a life', revive: 'Get a life',
  hintsOut: 'Out of hints', hintAd: 'Watch an ad, get a hint', hintFree: 'Get a hint',
  adFail: 'No ad right now. Try again soon.',
  won: 'Done!', perfect: 'Perfect!', next: 'Next level', again: 'New puzzle', share: 'Share', copied: 'Copied!', record: 'Record!',
  use: 'Use theme', apply: 'Do it', gotIt: 'Close hint',
  sound: 'Sound', music: 'Music', haptics: 'Vibration', bold: 'Show forms', language: 'Language',
  solved: 'Solved', bestStreak: 'Best streak', perfects: 'Perfect', totalTime: 'Time played', bestTimes: 'Best time',
  unlockLevels: (n) => `Level ${n}`, unlockStreak: (n) => `${n} day streak`,
  ruleLine: 'One per row and column', ruleField: 'One per colour', ruleTouch: 'Never touching',
  adTitle: 'Ad', adBody: 'A real ad is shown here.', adReward: 'Collect', adSkip: 'Skip', adClose: 'Keep playing',
  board: (n) => `Board, ${n} by ${n}. Arrow keys move, space places a stone, X crosses out.`,
  cellState: { empty: 'empty', cross: 'crossed', auto: 'ruled out', locked: 'ruled out', stone: 'stone' },
  themeNames: { keramik: 'Ceramic', skiffer: 'Slate', jul: 'Christmas', hav: 'Under water', botanisk: 'Botanic', lava: 'Lava', godis: 'Candy', galax: 'Galaxy' },
  forms: {
    circle: 'circles', square: 'squares', triangle: 'triangles', star: 'stars', plus: 'pluses', heart: 'hearts', moon: 'moons', drop: 'drops', hourglass: 'hourglasses',
    leaf: 'leaves', flower: 'flowers', mushroom: 'mushrooms', spruce: 'spruces', tulip: 'tulips', acorn: 'acorns', apple: 'apples', sun: 'suns', clover: 'clovers', bolt: 'bolts', carrot: 'carrots',
    bauble: 'baubles', gift: 'gifts', bell: 'bells', mitten: 'mittens', snowflake: 'snowflakes', gingerbread: 'gingerbread men', candle: 'candles', stocking: 'stockings',
    fish: 'fish', starfish: 'starfish', shell: 'shells', jellyfish: 'jellyfish', whale: 'whales', crab: 'crabs', turtle: 'turtles', anchor: 'anchors', coral: 'corals', bubbles: 'bubbles',
    flame: 'flames', volcano: 'volcanoes', gem: 'gems', egg: 'dragon eggs', hammer: 'hammers', meteor: 'meteors', bone: 'bones', crown: 'crowns', chili: 'chillies', shield: 'shields',
    candy: 'candies', icecream: 'ice creams', donut: 'donuts', cupcake: 'cupcakes', popsicle: 'popsicles', cherries: 'cherries', strawberry: 'strawberries', lollipop: 'lollipops', chocolate: 'chocolate bars',
    planet: 'planets', rocket: 'rockets', sparkle: 'sparkles', ufo: 'flying saucers', alien: 'aliens', comet: 'comets', satellite: 'satellites', helmet: 'helmets',
  },
  row: (n) => `row ${n}`, col: (n) => `column ${n}`, field: (f) => `the field of ${f}`,
  hSingle: { region: 'Only one cell left in this colour!', row: 'Only one cell left in this row!', col: 'Only one cell left in this column!' },
  hBlock: { region: 'A stone here takes every spot a colour has left.', row: 'A stone here takes every spot left in a row.', col: 'A stone here takes every spot left in a column.' },
  hFieldInLine: 'This colour only fits on this line. Cross out the rest of the line.',
  hLineInField: 'This line has one colour left. Cross out that colour elsewhere.',
  hFieldsShare: (n) => `${n} colours share ${n} lines. Cross out the rest of those lines.`,
  hLinesShare: (n) => `${n} lines share ${n} colours. Cross out those colours elsewhere.`,
  hWrongStone: 'This stone is wrong.',
  hWrongCross: 'Wrong cross. This cell is possible.',
};

const DICT: Record<Lang, Strings> = { sv, en };
export let t: Strings = sv;
export let lang: Lang = 'sv';

export function setLang(l: Lang): void {
  lang = l;
  t = DICT[l];
  document.documentElement.lang = l;
}

export function detectLang(): Lang {
  return navigator.language.toLowerCase().startsWith('sv') ? 'sv' : 'en';
}

export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}
