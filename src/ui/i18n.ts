import type { Unit } from '../game/rules.ts';

export type Lang = 'sv' | 'en';

const sv = {
  tagline: 'En sten i varje rad, kolumn och fält',
  play: 'Spela', continue: 'Fortsätt', journey: 'Resan', daily: 'Dagens', zen: 'Zen',
  level: (n: number) => `Bana ${n}`,
  dailyDone: 'Klart för i dag', dailyWaiting: 'Nytt pussel väntar',
  streak: (n: number) => (n === 1 ? '1 dag i rad' : `${n} dagar i rad`),
  zenLine: 'Välj storlek, utan liv och klocka',
  themes: 'Teman', stats: 'Statistik', settings: 'Inställningar', back: 'Tillbaka', close: 'Stäng',
  pro: 'Kroma Pro', proButton: 'Ta bort reklam',
  proTitle: 'Kroma Pro', proOwned: 'Kroma Pro är aktivt', proThanks: 'Tack! Kroma Pro är aktivt.',
  proPoints: ['Inga annonser', 'Obegränsat med ledtrådar', 'Alla teman direkt', 'Hela arkivet med dagens pussel'],
  proOnce: 'Betala en gång, behåll för alltid.',
  buy: 'Lås upp Kroma Pro', haveKey: 'Jag har en licensnyckel', keyLabel: 'Licensnyckel', activate: 'Aktivera',
  keyBad: 'Nyckeln gick inte att aktivera. Kontrollera att hela nyckeln är med.',
  keyNet: 'Ingen kontakt med butiken. Kontrollera uppkopplingen och försök igen.',
  revoke: 'Ta bort Pro från enheten',
  chapters: ['Lera', 'Drejskiva', 'Första bränningen', 'Glasyr', 'Kobolt', 'Mönster', 'Stora fatet', 'Sprickor', 'Mästarprov', 'Ugnens hjärta'],
  beyond: 'Bortom ugnen', locked: 'låst', starsOf: (n: number) => `${n} av 3 stjärnor`,
  today: 'I dag', archive: 'Arkiv', archiveNote: 'Tidigare pussel. Räknas inte in i sviten.',
  unlockAd: 'Se en annons för att låsa upp pusslet', dailyNo: (n: number) => `Nr ${n}`,
  size: 'Storlek', difficulty: 'Svårighet', easy: 'Lätt', medium: 'Medel', hard: 'Svår', newPuzzle: 'Nytt pussel', resume: 'Fortsätt pusslet',
  stone: 'Sten', cross: 'Kryss', undo: 'Ångra', clear: 'Rensa', hint: 'Ledtråd', pause: 'Paus', rules: 'Regler',
  lives: (n: number) => `${n} liv kvar`,
  paused: 'Paus', restart: 'Börja om', quit: 'Till menyn', resumeGame: 'Spela vidare',
  failTitle: 'Slut på liv', failBody: 'Brädet ligger kvar. Fortsätt där du är eller börja om.',
  reviveAd: 'Se en annons, få ett liv', revive: 'Fortsätt med ett liv',
  hintsOut: 'Slut på ledtrådar', hintsOutBody: 'Du får en ny var femte bana i Resan. Eller hämta en nu.',
  hintAd: 'Se en annons, få en ledtråd', hintFree: 'Hämta en ledtråd',
  adFail: 'Ingen annons gick att visa just nu. Försök igen om en stund.',
  won: ['Fint bränt', 'Där satt den', 'Helt i balans', 'Snyggt lagt'], perfect: 'Felfritt',
  next: 'Nästa bana', again: 'Ett till', share: 'Dela', copied: 'Kopierat', time: 'Tid', record: 'Nytt rekord',
  freeHint: 'Du fick en ledtråd', newTheme: (n: string) => `Nytt tema: ${n}`, use: 'Använd',
  apply: 'Gör det', gotIt: 'Jag gör det själv',
  sound: 'Ljud', music: 'Musik', haptics: 'Vibration', autoCross: 'Kryssa automatiskt', autoCrossNote: 'En sten kryssar allt den utesluter',
  bold: 'Tydliga former', boldNote: 'Större former och kraftigare kanter i fälten', language: 'Språk',
  tipCross: 'Dra över rutor för att kryssa dem. Dubbeltryck lägger en sten.',
  solved: 'Lösta pussel', bestStreak: 'Längsta svit', perfects: 'Felfria', totalTime: 'Speltid', bestTimes: 'Snabbaste tid', noTimes: 'Lös en bana i Resan eller Dagens, så hamnar tiden här.',
  unlockLevels: (n: number) => `Klara ${n} banor i Resan`, unlockStreak: (n: number) => `${n} dagar i rad med Dagens`, chosen: 'Valt',
  ruleLine: 'En sten i varje rad och kolumn', ruleField: 'En sten i varje fält', ruleTouch: 'Stenar får inte röra varandra, inte ens i hörnen',
  adTitle: 'Reklampaus', adBody: 'Här visas en riktig annons i den färdiga versionen.', adReward: 'Hämta belöningen', adSkip: 'Hoppa över', adClose: 'Spela vidare',
  board: (n: number) => `Spelbräde ${n} gånger ${n}. Piltangenter flyttar, mellanslag lägger sten, X kryssar.`,
  cellState: { empty: 'tom', cross: 'kryss', auto: 'utesluten', locked: 'utesluten', stone: 'sten' },
  themeNames: { keramik: 'Nordisk keramik', skiffer: 'Skiffer', pastell: 'Pastellstudio', botanisk: 'Botanisk', lino: 'Linoleum', midvinter: 'Midvinter' },
  forms: {
    circle: 'cirklar', square: 'kvadrater', triangle: 'trianglar', star: 'stjärnor', plus: 'plus', heart: 'hjärtan', moon: 'månar', drop: 'droppar', hourglass: 'timglas',
    leaf: 'löv', flower: 'blommor', mushroom: 'svampar', spruce: 'granar', tulip: 'tulpaner', acorn: 'ekollon', apple: 'äpplen', sun: 'solar', clover: 'klöver',
  } as Record<string, string>,
  row: (n: number) => `rad ${n}`, col: (n: number) => `kolumn ${n}`, field: (f: string) => `fältet med ${f}`, and: 'och',
  hSingle: (u: string) => `Det finns bara en ruta kvar i ${u}. Där måste stenen ligga.`,
  hConfinedField: (u: string, w: string) => `Stenen i ${u} måste ligga i ${w}. Inget annat får plats där, så kryssa resten.`,
  hConfinedLine: (u: string, w: string) => `I ${u} finns bara rutor från ${w}. Fältets sten måste ligga där, så kryssa fältets övriga rutor.`,
  hBlock: (u: string) => `En sten här skulle ta alla platser som finns kvar för ${u}. Kryssa.`,
  hGroupField: (u: string, w: string) => `Tillsammans ryms ${u} bara i ${w}. De behöver allt utrymme där, så kryssa resten.`,
  hGroupLine: (u: string, w: string) => `I ${u} finns bara rutor från ${w}. Fältens stenar måste ligga där, så kryssa deras övriga rutor.`,
  hWrongStone: 'Den här stenen ligger fel. Lyft bort den och tänk om därifrån.',
  hWrongCross: 'Det här krysset stämmer inte. Rutan är fortfarande möjlig.',
};

export type Strings = typeof sv;

const en: Strings = {
  tagline: 'One stone in every row, column and field',
  play: 'Play', continue: 'Continue', journey: 'Journey', daily: 'Daily', zen: 'Zen',
  level: (n) => `Level ${n}`,
  dailyDone: 'Done for today', dailyWaiting: 'A new puzzle is waiting',
  streak: (n) => (n === 1 ? '1 day in a row' : `${n} days in a row`),
  zenLine: 'Pick a size, no lives, no clock',
  themes: 'Themes', stats: 'Statistics', settings: 'Settings', back: 'Back', close: 'Close',
  pro: 'Kroma Pro', proButton: 'Remove ads',
  proTitle: 'Kroma Pro', proOwned: 'Kroma Pro is active', proThanks: 'Thank you! Kroma Pro is active.',
  proPoints: ['No ads', 'Unlimited hints', 'Every theme right away', 'The full archive of daily puzzles'],
  proOnce: 'Pay once, keep it forever.',
  buy: 'Unlock Kroma Pro', haveKey: 'I have a licence key', keyLabel: 'Licence key', activate: 'Activate',
  keyBad: 'That key could not be activated. Check that you copied all of it.',
  keyNet: 'Could not reach the shop. Check your connection and try again.',
  revoke: 'Remove Pro from this device',
  chapters: ['Clay', 'The wheel', 'First firing', 'Glaze', 'Cobalt', 'Patterns', 'The big plate', 'Cracks', 'Masterpiece', 'Heart of the kiln'],
  beyond: 'Beyond the kiln', locked: 'locked', starsOf: (n) => `${n} of 3 stars`,
  today: 'Today', archive: 'Archive', archiveNote: 'Earlier puzzles. They do not count towards your streak.',
  unlockAd: 'Watch an ad to unlock this puzzle', dailyNo: (n) => `No. ${n}`,
  size: 'Size', difficulty: 'Difficulty', easy: 'Easy', medium: 'Medium', hard: 'Hard', newPuzzle: 'New puzzle', resume: 'Continue puzzle',
  stone: 'Stone', cross: 'Cross', undo: 'Undo', clear: 'Clear', hint: 'Hint', pause: 'Pause', rules: 'Rules',
  lives: (n) => (n === 1 ? '1 life left' : `${n} lives left`),
  paused: 'Paused', restart: 'Start over', quit: 'Main menu', resumeGame: 'Keep playing',
  failTitle: 'Out of lives', failBody: 'Your board is still here. Carry on or start over.',
  reviveAd: 'Watch an ad, get a life', revive: 'Carry on with one life',
  hintsOut: 'Out of hints', hintsOutBody: 'You get a new one every fifth Journey level. Or pick one up now.',
  hintAd: 'Watch an ad, get a hint', hintFree: 'Pick up a hint',
  adFail: 'No ad is available right now. Try again in a moment.',
  won: ['Nicely fired', 'That fits', 'In perfect balance', 'Neatly placed'], perfect: 'Flawless',
  next: 'Next level', again: 'Another one', share: 'Share', copied: 'Copied', time: 'Time', record: 'New record',
  freeHint: 'You got a hint', newTheme: (n) => `New theme: ${n}`, use: 'Use',
  apply: 'Do it', gotIt: 'I will do it',
  sound: 'Sound', music: 'Music', haptics: 'Vibration', autoCross: 'Cross automatically', autoCrossNote: 'A stone crosses out everything it rules out',
  bold: 'Clear forms', boldNote: 'Larger forms and stronger edges in the fields', language: 'Language',
  tipCross: 'Drag across cells to cross them out. Double tap places a stone.',
  solved: 'Puzzles solved', bestStreak: 'Longest streak', perfects: 'Flawless', totalTime: 'Time played', bestTimes: 'Fastest time', noTimes: 'Solve a Journey or Daily puzzle and your time shows up here.',
  unlockLevels: (n) => `Finish ${n} Journey levels`, unlockStreak: (n) => `${n} Dailies in a row`, chosen: 'In use',
  ruleLine: 'One stone in every row and column', ruleField: 'One stone in every field', ruleTouch: 'Stones never touch, not even at the corners',
  adTitle: 'Ad break', adBody: 'A real ad is shown here in the finished version.', adReward: 'Collect reward', adSkip: 'Skip', adClose: 'Keep playing',
  board: (n) => `Board, ${n} by ${n}. Arrow keys move, space places a stone, X crosses out.`,
  cellState: { empty: 'empty', cross: 'crossed', auto: 'ruled out', locked: 'ruled out', stone: 'stone' },
  themeNames: { keramik: 'Nordic ceramic', skiffer: 'Slate', pastell: 'Pastel studio', botanisk: 'Botanical', lino: 'Linocut', midvinter: 'Midwinter' },
  forms: {
    circle: 'circles', square: 'squares', triangle: 'triangles', star: 'stars', plus: 'pluses', heart: 'hearts', moon: 'moons', drop: 'drops', hourglass: 'hourglasses',
    leaf: 'leaves', flower: 'flowers', mushroom: 'mushrooms', spruce: 'spruces', tulip: 'tulips', acorn: 'acorns', apple: 'apples', sun: 'suns', clover: 'clovers',
  },
  row: (n) => `row ${n}`, col: (n) => `column ${n}`, field: (f) => `the field of ${f}`, and: 'and',
  hSingle: (u) => `Only one cell is left in ${u}. The stone has to go there.`,
  hConfinedField: (u, w) => `The stone in ${u} has to be in ${w}. Nothing else fits there, so cross out the rest.`,
  hConfinedLine: (u, w) => `All open cells in ${u} belong to ${w}. That field's stone has to be there, so cross out its other cells.`,
  hBlock: (u) => `A stone here would take every spot left for ${u}. Cross it out.`,
  hGroupField: (u, w) => `Together, ${u} only fit in ${w}. They need all the room there, so cross out the rest.`,
  hGroupLine: (u, w) => `All open cells in ${u} belong to ${w}. Those stones have to be there, so cross out their other cells.`,
  hWrongStone: 'This stone is in the wrong place. Lift it and think again from there.',
  hWrongCross: 'This cross is not right. The cell is still possible.',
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

export function joinList(parts: string[]): string {
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} ${t.and} ${parts[parts.length - 1]}`;
}

/** `formOf` gives the form name of a region. */
export function unitName(u: Unit, formOf: (region: number) => string): string {
  return u.type === 'row' ? t.row(u.index + 1) : u.type === 'col' ? t.col(u.index + 1) : t.field(formOf(u.index));
}

export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}
