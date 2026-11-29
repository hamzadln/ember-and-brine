// The sounds, synthesised in the browser: no audio files, nothing loaded over the network.
//
// The context only starts after a key or a click, as browsers require. When it has not started the
// calls are no-ops, so the game is silent but never broken.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Start the audio context, if the browser will allow it. */
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  /** A short burst of filtered noise, the body of an impact. */
  noise(duration, gain, frequency) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      const fade = 1 - i / frames;
      data[i] = (Math.random() * 2 - 1) * fade * fade;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 1.1;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  }

  /** A tone that falls in pitch, the body of a hit. */
  tone(from, to, duration, gain, type = 'sine') {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), now + duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** A swing that cuts through the air. */
  whoosh() {
    this.noise(0.16, 0.12, 1600);
  }

  /** A clean hit: a thud and a crack. */
  hit(heavy) {
    if (heavy) {
      this.noise(0.26, 0.5, 420);
      this.tone(160, 44, 0.3, 0.42, 'triangle');
    } else {
      this.noise(0.14, 0.3, 900);
      this.tone(240, 90, 0.16, 0.26, 'triangle');
    }
  }

  /** A block: a hard, bright clang. */
  block() {
    this.noise(0.1, 0.24, 3200);
    this.tone(880, 620, 0.12, 0.14, 'square');
  }

  /** A guard that breaks: a descending wail. */
  guardBreak() {
    this.tone(520, 90, 0.45, 0.3, 'sawtooth');
  }

  /** The bell that starts a round. */
  bell() {
    this.tone(1046, 1040, 0.5, 0.22, 'triangle');
    this.tone(1568, 1560, 0.35, 0.1, 'sine');
  }

  /** The fall of a knockout. */
  ko() {
    this.tone(300, 50, 0.7, 0.4, 'sawtooth');
    this.noise(0.5, 0.3, 200);
  }
}
