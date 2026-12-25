/** The music's harmony. Every pitched sound in the game takes its notes from here, so it always fits what is playing. */
export const D3 = 146.83;
/** D minor. */
export const SCALE = [0, 2, 3, 5, 7, 8, 10];
export const hz = (semitones: number) => D3 * 2 ** (semitones / 12);
export const pitchClass = (semitones: number) => ((semitones % 12) + 12) % 12;

/**
 * Skarv's progression an octave down, in semitones from D3, above a bass that stays on D and A.
 * The major seventh of B flat is left to that bass: up close the two would growl.
 */
export const CHORDS = [
  [0, 3, 7, 10], // Dm7
  [0, 3, 8, 15], // Bb
  [3, 7, 10, 15], // F
  [-2, 5, 7, 14], // C6
];
export const HOME = 0;

/** The chord's notes from low to high through the octaves. */
export function ladder(chord: number): number[] {
  const classes = new Set(CHORDS[chord].map(pitchClass));
  return Array.from({ length: 49 }, (_, s) => s).filter((s) => classes.has(s % 12));
}

/** Step on the ladder, held within its ends. */
export function chordTone(chord: number, step: number): number {
  const l = ladder(chord);
  return l[Math.max(0, Math.min(l.length - 1, Math.round(step)))];
}
