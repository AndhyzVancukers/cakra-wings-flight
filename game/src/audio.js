// Procedural cockpit sound: a puttering engine, wind over the wings and
// a bright chime when a ring is threaded. No audio files, all WebAudio.

export class CockpitAudio {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.wind = null;
  }

  start() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 124;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);
    osc.start();
    osc2.start();
    this.engine = { osc, osc2, filter };

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(ctx.destination);
    noise.start();
    this.wind = { filter: windFilter };
  }

  update(plane) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 52 + plane.throttle * 88;
    this.engine.osc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engine.osc2.frequency.setTargetAtTime(rpm * 2.02, t, 0.08);
    this.engine.filter.frequency.setTargetAtTime(320 + plane.throttle * 760, t, 0.1);
    this.engineGain.gain.setTargetAtTime(plane.crashed ? 0 : 0.018 + plane.throttle * 0.05, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.09, plane.speed / 1400), t, 0.15);
    this.wind.filter.frequency.setTargetAtTime(480 + plane.speed * 7, t, 0.15);
  }

  chime(step = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const notes = [659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * (1 + step * 0.03);
      const at = ctx.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.14, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.6);
    });
  }

  thud(hard = false) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hard ? 72 : 110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(hard ? 0.32 : 0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  }
}
