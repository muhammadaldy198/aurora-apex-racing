// Procedural WebAudio: engine note that climbs with speed, drift hiss,
// countdown beeps and a finish chime. No audio files, no network.
export class RaceAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      this.engine = this.ctx.createOscillator(); this.engine.type = 'sawtooth';
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 900;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
      this.engine.start();
      const noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.hiss = this.ctx.createBufferSource(); this.hiss.buffer = noise; this.hiss.loop = true;
      const band = this.ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 2400;
      this.hissGain = this.ctx.createGain(); this.hissGain.gain.value = 0;
      this.hiss.connect(band).connect(this.hissGain).connect(this.master);
      this.hiss.start();
    } catch { this.muted = true; }
  }
  update(speedPct, drifting, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(58 + speedPct * 235, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(500 + speedPct * 2600, t, 0.08);
    this.engineGain.gain.setTargetAtTime(racing ? 0.10 + speedPct * 0.16 : 0, t, 0.1);
    this.hissGain.gain.setTargetAtTime(drifting ? 0.20 : 0, t, 0.05);
  }
  beep(final) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square'; o.frequency.value = final ? 880 : 440;
    g.gain.setValueAtTime(0.22, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (final ? 0.55 : 0.22));
    o.connect(g).connect(this.master); o.start(); o.stop(this.ctx.currentTime + 0.6);
  }
  chime() { [660, 880, 1108].forEach((f, i) => setTimeout(() => {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.2, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.7);
    o.connect(g).connect(this.master); o.start(); o.stop(this.ctx.currentTime + 0.75);
  }, i * 160)); }
}
