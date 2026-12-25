/** The music's harmony. Every pitched sound in the game takes its notes from here, so it always fits what is playing. */
export const D3 = 146.83;
export const DORIAN = [0, 2, 3, 5, 7, 9, 10];
export const hz = (semitones: number) => D3 * 2 ** (semitones / 12);

/** Four voices per chord, in semitones over D3, above a bass that stays on D and A. Neighbours share notes, so changes are soft. */
export const CHORDS = [
  [7, 10, 12, 15], // Dm7
  [5, 10, 12, 14], // C add9
  [5, 9, 12, 17], // G
  [7, 10, 14, 17], // Am7
  [3, 10, 12, 19], // F6
];
export const HOME = 0;

/** The chord's notes from low to high through the octaves. */
export function ladder(chord: number): number[] {
  const classes = new Set(CHORDS[chord].map((s) => s % 12));
  return Array.from({ length: 37 }, (_, s) => s).filter((s) => classes.has(s % 12));
}

/** Step on the ladder, held within its ends. */
export function chordTone(chord: number, step: number): number {
  const l = ladder(chord);
  return l[Math.max(0, Math.min(l.length - 1, Math.round(step)))];
}
