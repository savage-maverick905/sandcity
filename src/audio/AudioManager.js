export class AudioManager {
  volume = .5;
  constructor() { addEventListener('pointerdown', () => this.start()); addEventListener('keydown', () => this.start()); }
  start() {
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new AudioContext();
    const voice = (type, dest) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(dest); o.start(); return { o, g }; };
    const low = c.createBiquadFilter(); low.frequency.value = 500; low.connect(c.destination); this.low = low;
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.buf = buf;
    const noise = c.createBufferSource(); noise.buffer = buf; noise.loop = true;
    this.rain = c.createGain(); this.rain.gain.value = 0; noise.connect(this.rain).connect(c.destination); noise.start();
    this.engine = voice('sawtooth', low); this.horn = voice('square', c.destination); this.horn.o.frequency.value = 370;
  }
  shot(big) {
    if (!this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime;
    s.buffer = this.buf; f.type = 'lowpass'; f.frequency.value = big ? 400 : 2500;
    g.gain.setValueAtTime((big ? .9 : .25) * this.volume, t); g.gain.exponentialRampToValueAtTime(.001, t + (big ? .8 : .12));
    s.connect(f).connect(g).connect(c.destination); s.start(); s.stop(t + 1);
  }
  update(car, horn, wet = 0) {
    if (!this.ctx) return;
    this.rain.gain.setTargetAtTime(wet * .06 * this.volume, this.ctx.currentTime, .2);
    const t = this.ctx.currentTime, r = car ? Math.abs(car.speed) / car.spec.max : 0, fly = car?.spec.fly;
    this.engine.o.frequency.setTargetAtTime((fly ? 90 : 45) + r * (fly ? 220 : 130), t, .08);
    this.low.frequency.setTargetAtTime(fly ? 1500 : 500, t, .1);
    this.engine.g.gain.setTargetAtTime(car ? (.08 + r * .12) * this.volume : 0, t, .08);
    this.horn.g.gain.setTargetAtTime(car && horn ? .08 * this.volume : 0, t, .02);
  }
}
