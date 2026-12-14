// Synthesised sound: no audio files, just WebAudio. Waves underneath, a
// plip for the bobber, a bright blip on the bite, a creak as tension climbs
// and a little arpeggio when a fish lands. M mutes.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  startWaves() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      last = last * 0.97 + (Math.random() * 2 - 1) * 0.05;
      data[i] = last * 2.4;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    lfo.start();
  }

  tone(freq, seconds, type = 'sine', volume = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  play(event) {
    if (!this.ctx || this.muted) return;
    switch (event) {
      case 'cast': this.tone(320, 0.35, 'sine', 0.1, 720); break;
      case 'splash': this.tone(520, 0.22, 'sine', 0.16, 180); break;
      case 'nibble': this.tone(880, 0.09, 'triangle', 0.1); break;
      case 'bite':
        this.tone(1180, 0.14, 'triangle', 0.24);
        this.tone(1560, 0.2, 'triangle', 0.24, null, 0.1);
        break;
      case 'hook': this.tone(240, 0.3, 'sawtooth', 0.08, 420); break;
      case 'surge': this.tone(150, 0.4, 'sawtooth', 0.06, 110); break;
      case 'snap': this.tone(900, 0.3, 'square', 0.12, 120); break;
      case 'escape': this.tone(620, 0.35, 'sine', 0.12, 300); break;
      case 'caught':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.2, null, i * 0.11));
        break;
      case 'buy': this.tone(988, 0.16, 'triangle', 0.18); this.tone(1319, 0.24, 'triangle', 0.18, null, 0.09); break;
      default: break;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
