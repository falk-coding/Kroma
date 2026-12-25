import { CHORDS, chordTone, HOME, hz } from './harmony.ts';

/**
 * Every sound is synthesised. No audio files.
 * D dorian: a pad that slowly changes chord behind a wandering filter, wind and far-off bells.
 * Effects take their notes from the chord that is playing.
 */
const CHORD_SECONDS = 17;

interface Tone {
  freq: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
  pan?: number;
  reverb?: number;
  bus?: GainNode;
}

export class Sound {
  private on = true;
  private musicOn = false;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private droneFilter!: BiquadFilterNode;
  private pad: { oscs: OscillatorNode[]; amp: GainNode; level: number }[] = [];
  private chord = HOME;
  private chordTimer = 0;
  private bellTimer = 0;
  private phraseAt = 0;
  private asked = 0;
  private held = false;
  private silence: HTMLAudioElement | null = null;

  configure(sound: boolean, music: boolean): void {
    this.on = sound;
    this.musicOn = music;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(sound ? 1 : 0, t, 0.03);
    this.music.gain.setTargetAtTime(music ? 1 : 0, t, 0.3);
  }

  /**
   * Call from a finished gesture (pointerup, touchend, click, keydown). Phones refuse to start audio when a finger
   * goes down, and iOS can leave a context stuck: if an earlier resume never took, start over with a new one.
   */
  unlock(): void {
    if (this.held || (!this.on && !this.musicOn)) return;
    if (this.ctx && this.ctx.state !== 'running' && this.asked && performance.now() - this.asked > 700) {
      clearTimeout(this.bellTimer);
      clearTimeout(this.chordTimer);
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ignoreRingerSwitch();
      this.build(new AC());
      this.asked = 0;
    }
    if (this.ctx!.state === 'running') {
      this.asked = 0;
      return;
    }
    this.asked ||= performance.now();
    void this.ctx!.resume().catch(() => {});
  }

  /** Silence during ads and in the background. */
  suspend(): void {
    this.held = true;
    this.silence?.pause();
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
  }
  resume(): void {
    this.held = false;
    this.asked = 0;
    void this.silence?.play().catch(() => {});
    if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }

  /** iOS mutes Web Audio with the ringer switch unless the page counts as media playback. */
  private ignoreRingerSwitch(): void {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) {
      try {
        session.type = 'playback';
      } catch {
        /* not allowed in this frame */
      }
    } else if (/iP(hone|ad|od)/.test(navigator.userAgent) && !this.silence) {
      const n = 800;
      const wav = new Uint8Array(44 + n).fill(128, 44);
      const v = new DataView(wav.buffer);
      [[0, 0x52494646], [8, 0x57415645], [12, 0x666d7420], [36, 0x64617461]].forEach(([at, x]) => v.setUint32(at, x));
      [[4, 36 + n], [16, 16], [24, 8000], [28, 8000], [40, n]].forEach(([at, x]) => v.setUint32(at, x, true));
      [[20, 1], [22, 1], [32, 1], [34, 8]].forEach(([at, x]) => v.setUint16(at, x, true));
      this.silence = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
      this.silence.loop = true;
      void this.silence.play().catch(() => {});
    }
  }

  // ---- Game events

  /** Stone on wood over a low D. The notes climb the chord as the board fills. */
  place(filled: number): void {
    const step = 3 + filled * 6;
    this.knock(720, 0.09, 0.42);
    this.tone({ freq: hz(0), to: hz(-12), decay: 0.16, gain: 0.45 });
    this.pluck(this.note(step), 0.03, 0.2);
    this.pluck(this.note(step + 2), 0.12, 0.1);
    this.warmth(filled);
  }
  cross(i = 0): void {
    this.knock(2100 + (i % 6) * 160, 0.035, 0.2);
    this.tone({ freq: this.note(4 + (i % 6)), type: 'triangle', decay: 0.09, gain: 0.08 });
  }
  /** Soft rubber eraser: two short strokes. */
  erase(): void {
    this.knock(900, 0.07, 0.22);
    this.knock(720, 0.09, 0.18, 0.075);
  }
  bounce(): void {
    this.tone({ freq: hz(0), to: hz(-5), type: 'triangle', decay: 0.13, gain: 0.3 });
    this.knock(420, 0.05, 0.16, 0.05);
  }
  wrong(): void {
    this.tone({ freq: hz(-5), to: hz(-12), type: 'triangle', decay: 0.3, gain: 0.35 });
    this.tone({ freq: this.note(1), to: this.note(0), type: 'triangle', at: 0.05, decay: 0.4, gain: 0.1, reverb: 0.5 });
    this.knock(380, 0.07, 0.2);
  }
  hint(): void {
    [5, 7, 9].forEach((s, i) => this.pluck(this.note(s), i * 0.08, 0.13));
  }
  /** The music goes home to D minor. One rising note per hopping stone, then the same chord with bass. */
  win(count: number, step: number): void {
    this.setChord(HOME, 0.15);
    for (let i = 0; i < count; i++) this.pluck(this.note(2 + (i * 7) / Math.max(1, count - 1)), i * step, 0.17, (i / count - 0.5) * 0.9);
    const at = count * step + 0.05;
    [0, 7, 12, 15, 19, 22].forEach((v, i) =>
      this.tone({ freq: hz(v), type: 'triangle', at: at + i * 0.012, attack: 0.02, decay: 2.2, gain: 0.1, pan: i % 2 ? 0.35 : -0.35, reverb: 0.6 }));
    this.tone({ freq: hz(-12), to: hz(-24), at, attack: 0.008, decay: 1.2, gain: 0.45 });
    [27, 31, 36].forEach((v, i) => this.pluck(hz(v), at + 0.2 + i * 0.09, 0.08));
  }
  letter(i: number): void {
    this.knock(1500, 0.05, 0.2);
    this.pluck(this.note(i * 2 + 2), 0, 0.24);
  }
  ui(): void {
    this.knock(1500, 0.05, 0.18);
    this.tone({ freq: this.note(5), to: this.note(4), type: 'triangle', decay: 0.07, gain: 0.12 });
  }
  /** 0..1. The music opens up as the board fills. */
  warmth(v: number): void {
    if (this.ctx) this.droneFilter.frequency.setTargetAtTime(430 + v * 450, this.ctx.currentTime, 0.8);
  }

  // ---- Building blocks

  /** A note from the chord that is playing right now. */
  private note(step: number): number {
    return hz(chordTone(this.chord, step));
  }

  /** Voices fade over to the new chord one after another. */
  private setChord(chord: number, stagger = 1.1): void {
    const ctx = this.ctx;
    if (!ctx) return;
    clearTimeout(this.chordTimer);
    this.chordTimer = window.setTimeout(() => {
      // Out and home again, never the same twice in a row
      const away = CHORDS.map((_, i) => i).filter((i) => i !== HOME && i !== this.chord);
      this.setChord(!this.musicOn || (this.chord !== HOME && Math.random() < 0.45) ? HOME : away[Math.floor(Math.random() * away.length)]);
    }, CHORD_SECONDS * 1000);
    if (chord === this.chord) return;
    const from = CHORDS[this.chord];
    this.chord = chord;
    CHORDS[chord].forEach((semi, i) => {
      if (semi === from[i]) return;
      const { oscs, amp, level } = this.pad[i];
      const t = ctx.currentTime + i * stagger;
      const fade = Math.min(0.5, stagger);
      amp.gain.cancelScheduledValues(ctx.currentTime);
      amp.gain.setTargetAtTime(0, t, fade / 4);
      for (const o of oscs) {
        o.frequency.cancelScheduledValues(ctx.currentTime);
        o.frequency.setValueAtTime(hz(semi), t + fade * 1.5);
      }
      amp.gain.setTargetAtTime(level, t + fade * 1.5, fade * 1.4);
    });
  }

  private tone(o: Tone): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || (!o.bus && !this.on)) return;
    const t = ctx.currentTime + (o.at ?? 0);
    const attack = o.attack ?? 0.003;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + attack + o.decay);
    osc.connect(this.env(t, attack, o.decay, o.gain, o.pan ?? 0, o.reverb ?? 0.12, o.bus));
    osc.start(t);
    osc.stop(t + attack + o.decay + 0.05);
  }

  /** Kalimba-like pluck. */
  private pluck(freq: number, at: number, gain: number, pan = 0, bus?: GainNode): void {
    this.tone({ freq, at, decay: 0.8, gain, pan, reverb: 0.45, bus });
    this.tone({ freq: freq * 3.01, at, decay: 0.12, gain: gain * 0.25, pan, reverb: 0.3, bus });
  }

  private knock(freq: number, decay: number, gain: number, at = 0): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.on) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.4;
    src.connect(f).connect(this.env(t, 0.002, decay, gain, 0, 0.15));
    src.start(t, Math.random() * 1.5, decay + 0.1);
  }

  private env(t: number, attack: number, decay: number, gain: number, pan: number, send: number, bus = this.sfx): GainNode {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    let out: AudioNode = g;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      out = g.connect(p);
    }
    out.connect(bus);
    const wet = ctx.createGain();
    wet.gain.value = send;
    out.connect(wet).connect(this.reverb);
    return g;
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = 0.95;
    // Takes the edge off everything: felt rather than glass
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2400;
    soft.Q.value = -3;
    this.master.connect(soft).connect(limiter);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.on ? 1 : 0;
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = 0;
    this.music.gain.setTargetAtTime(this.musicOn ? 1 : 0, ctx.currentTime, 0.8);
    this.music.connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // A large, dark room
    const length = Math.floor(ctx.sampleRate * 2.6);
    const ir = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const k = i / length;
        low += (Math.random() * 2 - 1 - low) * (0.6 - 0.5 * k);
        d[i] = low * (1 - k) ** 3;
      }
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.7;
    this.reverb.connect(wet).connect(this.master);
    this.ambience(ctx);
  }

  /** The same family as Skarv: breathing pad, wind, sparse bells. Brighter, so phone speakers carry it. */
  private ambience(ctx: AudioContext): void {
    const lfo = (rate: number, depth: number, to: AudioParam) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = rate;
      const amount = ctx.createGain();
      amount.gain.value = depth;
      osc.connect(amount).connect(to);
      osc.start();
      return osc;
    };
    const f = (this.droneFilter = ctx.createBiquadFilter());
    f.type = 'lowpass';
    f.frequency.value = 430;
    f.Q.value = 5;
    f.connect(this.music);
    // The cutoff sweeps in cents, so it moves evenly to the ear. The third LFO bends the speed of the first:
    // the sweep wanders and never repeats itself.
    const sweep = lfo(0.021, 1050, f.detune);
    lfo(0.0066, 650, f.detune);
    lfo(0.0039, 0.009, sweep.frequency);

    // Bass that never moves
    const bass: [freq: number, type: OscillatorType, gain: number, rate: number][] = [
      [73.42, 'sawtooth', 0.04, 0.031], [73.6, 'sawtooth', 0.04, 0.043], [110, 'triangle', 0.06, 0.057], [146.83, 'triangle', 0.045, 0.071],
    ];
    for (const [freq, type, gain, rate] of bass) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const amp = ctx.createGain();
      amp.gain.value = gain;
      lfo(rate, gain * 0.6, amp.gain);
      osc.connect(amp).connect(f);
      osc.start();
    }

    // Four chord voices, each a slightly detuned pair, breathing and drifting sideways at their own pace
    this.chord = HOME;
    this.pad = CHORDS[HOME].map((semi, i) => {
      const level = 0.03 - i * 0.004;
      const amp = ctx.createGain();
      amp.gain.value = level;
      const breath = ctx.createGain();
      lfo(0.029 + i * 0.011, 0.4, breath.gain);
      const oscs = [-4, 4].map((cents) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = hz(semi);
        osc.detune.value = cents;
        osc.connect(amp);
        osc.start();
        return osc;
      });
      amp.connect(breath);
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        lfo(0.037 + i * 0.009, 0.55, pan.pan);
        breath.connect(pan).connect(f);
      } else breath.connect(f);
      return { oscs, amp, level };
    });
    this.setChord(HOME);

    const wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 480;
    band.Q.value = 1.1;
    const gust = ctx.createOscillator();
    gust.frequency.value = 0.06;
    const depth = ctx.createGain();
    depth.gain.value = 220;
    gust.connect(depth).connect(band.frequency);
    const level = ctx.createGain();
    level.gain.value = 0.03;
    wind.connect(band).connect(level).connect(this.music);
    wind.start();
    gust.start();

    // Bells wander up and down the chord in short phrases
    const bells = () => {
      this.bellTimer = window.setTimeout(bells, 2600 + Math.random() * 4200);
      if (!this.musicOn) return;
      this.phraseAt = Math.max(4, Math.min(9, this.phraseAt + Math.floor(Math.random() * 7) - 3));
      const count = 1 + Math.floor(Math.random() * 3);
      const pan = Math.random() * 1.2 - 0.6;
      for (let i = 0; i < count; i++) this.pluck(this.note(this.phraseAt + i * (Math.random() < 0.5 ? 1 : -1)), i * 0.42, 0.055 / (1 + i * 0.4), pan, this.music);
    };
    clearTimeout(this.bellTimer);
    this.phraseAt = 7;
    this.bellTimer = window.setTimeout(bells, 1200);
  }
}
