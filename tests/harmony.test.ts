import { expect, test } from 'vitest';
import { CHORDS, chordTone, DORIAN, HOME, ladder } from '../src/audio/harmony.ts';

test('every chord and every note an effect can play is in the scale of the music', () => {
  CHORDS.forEach((chord, i) => {
    for (const s of [...chord, ...ladder(i)]) expect(DORIAN).toContain(s % 12);
  });
});

test('effects only play notes of the current chord, and climb', () => {
  CHORDS.forEach((chord, i) => {
    const classes = chord.map((s) => s % 12);
    const notes = Array.from({ length: 10 }, (_, k) => chordTone(i, k));
    for (const s of notes) expect(classes).toContain(s % 12);
    expect([...notes].sort((a, b) => a - b)).toEqual(notes);
    expect(new Set(notes).size).toBe(10);
  });
});

test('the winning chord is the home chord', () => {
  const home = CHORDS[HOME].map((s) => s % 12);
  for (const s of [0, 7, 12, 15, 19, 22, 27, 31, 36]) expect(home).toContain(s % 12);
});
