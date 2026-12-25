import { expect, test } from 'vitest';
import { CHORDS, chordTone, HOME, ladder, pitchClass, SCALE } from '../src/audio/harmony.ts';

test('every chord and every note an effect can play is in the scale of the music', () => {
  CHORDS.forEach((chord, i) => {
    for (const s of [...chord, ...ladder(i)]) expect(SCALE).toContain(pitchClass(s));
  });
});

test('effects only play notes of the current chord, and climb', () => {
  CHORDS.forEach((chord, i) => {
    const classes = chord.map(pitchClass);
    const notes = Array.from({ length: 10 }, (_, k) => chordTone(i, k));
    for (const s of notes) expect(classes).toContain(s % 12);
    expect([...notes].sort((a, b) => a - b)).toEqual(notes);
    expect(new Set(notes).size).toBe(10);
  });
});

test('the winning chord is the home chord', () => {
  const home = CHORDS[HOME].map(pitchClass);
  for (const s of [-12, -5, 0, 3, 7, 10, 27, 31, 36]) expect(home).toContain(pitchClass(s));
});
