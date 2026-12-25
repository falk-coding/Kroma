/** Every sound is synthesised. No audio files. */

/** D major pentatonic, one tone per form. Any order of stones sounds good together. */
const FORM_NOTES = [62, 64, 66, 69, 71, 74, 76, 78, 81];
/** Chord growing underneath as the board fills up: Dmaj9 → Bm9 → Gmaj9 → Aadd9 → D6/9. */
const CHORDS = [[50, 57, 66], [47, 57, 66], [43, 59, 66], [45, 59, 64], [50, 59, 64]];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Sound {
  enabled = true;
  private ctx: AudioContext | null = null;
  private dry!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private music = false;
  private musicBus: GainNode | null = null;
  private musicTimer = 0;
  private bar = 0;

  /** Browsers only allow audio after a gesture. Safe to call on every one. */
  unlock(): void {
    if (!this.enabled && !this.music) return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());
      const out = ctx.createDynamicsCompressor();
      out.threshold.value = -14;
      out.connect(ctx.destination);
      this.dry = ctx.createGain();
      this.dry.gain.value = 0.8;
      this.dry.connect(out);
      const verb = ctx.createConvolver();
      verb.buffer = this.room(ctx);
      this.wet = ctx.createGain();
      this.wet.gain.value = 0.28;
      this.wet.connect(verb).connect(out);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
    if (this.music) this.startMusic();
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  /** Ceramic on wood: a dull knock plus the ring of the tile. `filled` 0..1 picks the chord. */
  place(form: number, filled: number): void {
    if (!this.ready()) return;
    const n = FORM_NOTES[form % 9];
    this.knock(0, 0.5, 210);
    this.ceramic(n + 12, 0, 0.17);
    const chord = CHORDS[Math.min(CHORDS.length - 1, Math.floor(filled * CHORDS.length))];
    chord.forEach((m, i) => this.tone(m, 0.03 + i * 0.03, 1.5, 0.05, 'triangle'));
  }

  cross(i = 0): void {
    if (!this.ready()) return;
    this.scratch(0, 0.045, 2600 + (i % 5) * 180, 0.12);
  }

  /** Soft rubber eraser: two short strokes. */
  erase(): void {
    if (!this.ready()) return;
    this.scratch(0, 0.07, 900, 0.16);
    this.scratch(0.075, 0.09, 720, 0.13);
  }

  bounce(): void {
    if (!this.ready()) return;
    this.knock(0, 0.35, 150);
    this.knock(0.07, 0.2, 130);
  }

  wrong(): void {
    if (!this.ready()) return;
    this.knock(0, 0.6, 110);
    this.tone(53, 0, 0.5, 0.11, 'triangle');
    this.tone(52, 0.09, 0.6, 0.11, 'triangle');
  }

  hint(): void {
    if (!this.ready()) return;
    [74, 81].forEach((m, i) => this.ceramic(m, i * 0.09, 0.12));
  }

  /** One note per hopping stone, then a warm chord. */
  win(forms: number[], step: number): void {
    if (!this.ready()) return;
    forms.map((f) => FORM_NOTES[f % 9]).sort((a, b) => a - b).forEach((m, i) => this.ceramic(m + 12, i * step, 0.15));
    const end = forms.length * step + 0.05;
    [38, 50, 57, 62, 66, 69, 76].forEach((m, i) => this.tone(m, end + i * 0.028, 3.2, 0.075, 'triangle'));
    [86, 90, 93].forEach((m, i) => this.ceramic(m, end + 0.25 + i * 0.09, 0.07));
  }

  letter(i: number): void {
    if (!this.ready()) return;
    this.knock(0, 0.3, 230);
    this.ceramic([62, 66, 69, 74, 78][i] + 12, 0, 0.2);
  }

  ui(): void {
    if (!this.ready()) return;
    this.knock(0, 0.22, 320);
  }

  setMusic(on: boolean): void {
    this.music = on;
    if (on) this.unlock();
    else if (this.musicBus && this.ctx) {
      clearTimeout(this.musicTimer);
      this.musicTimer = 0;
      const bus = this.musicBus;
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
      setTimeout(() => bus.disconnect(), 2500);
      this.musicBus = null;
    }
  }

  private ready(): boolean {
    return this.enabled && !!this.ctx && this.ctx.state === 'running';
  }

  /** Slow generative pad with a few kalimba notes. Never repeats exactly. */
  private startMusic(): void {
    if (this.musicBus || !this.ctx) return;
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.dry);
    this.musicBus.connect(this.wet);
    const step = () => {
      const bus = this.musicBus;
      if (!bus) return;
      this.musicTimer = window.setTimeout(step, 8000);
      if (this.ctx!.state !== 'running') return;
      const chord = CHORDS[[0, 1, 2, 3][this.bar++ % 4]];
      for (const m of chord) this.pad(m, bus);
      for (let i = 0; i < 5; i++)
        if (Math.random() < 0.6) this.ceramic(FORM_NOTES[Math.floor(Math.random() * 7)], 0.4 + i * 1.5 + Math.random() * 0.3, 0.06, bus);
    };
    step();
  }

  private pad(m: number, bus: AudioNode): void {
    const ctx = this.ctx!, t = ctx.currentTime;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 3);
    g.gain.linearRampToValueAtTime(0, t + 9.5);
    f.connect(g).connect(bus);
    for (const cents of [-6, 5]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(m);
      o.detune.value = cents;
      o.connect(f);
      o.start(t);
      o.stop(t + 9.6);
    }
  }

  private env(at: number, attack: number, decay: number, peak: number, bus?: AudioNode): GainNode {
    const ctx = this.ctx!, t = ctx.currentTime + at;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    if (bus) g.connect(bus);
    else {
      g.connect(this.dry);
      g.connect(this.wet);
    }
    return g;
  }

  private osc(type: OscillatorType, freq: number, at: number, dur: number, to: AudioNode): OscillatorNode {
    const ctx = this.ctx!, t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  private tone(m: number, at: number, dur: number, vol: number, type: OscillatorType): void {
    this.osc(type, hz(m), at, dur, this.env(at, 0.012, dur, vol));
  }

  /** Struck tile: inharmonic partials that die at different speeds. */
  private ceramic(m: number, at: number, vol: number, bus?: AudioNode): void {
    const f = hz(m);
    for (const [ratio, level, decay] of [[1, 1, 0.75], [2.76, 0.32, 0.22], [5.4, 0.14, 0.08]])
      this.osc('sine', f * ratio, at, decay, this.env(at, 0.002, decay, vol * level, bus));
  }

  /** Wooden body: a pitch drop plus a breath of noise. */
  private knock(at: number, vol: number, freq: number): void {
    const t = this.ctx!.currentTime + at;
    const o = this.osc('sine', freq * 1.7, at, 0.09, this.env(at, 0.001, 0.08, vol));
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
    this.scratch(at, 0.018, 1700, vol * 0.5);
  }

  private scratch(at: number, dur: number, freq: number, vol: number): void {
    const ctx = this.ctx!, t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.1;
    src.connect(f).connect(this.env(at, 0.004, dur, vol));
    src.start(t, Math.random() * 0.8, dur + 0.05);
  }

  /** Small warm room for the reverb. */
  private room(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 1.6);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) {
        low += ((Math.random() * 2 - 1) - low) * 0.35;
        d[i] = low * (1 - i / len) ** 3;
      }
    }
    return b;
  }
}
