// Фоновая музыка: играется кодом через WebAudio, без файлов.
// Уровень -1 — меню и пауза (только мягкий фон), 0 — начало забега, 1 — после минуты, 2 — после трёх минут и при угрозе, 3 — босс.
const MUSIC = {
  on: true, out: null, step: 0, next: 0, level: 0,
  // аккорды по такту: ля минор — фа — соль — ми минор; у босса — тревожный полутон
  ROOTS: [55, 43.65, 49, 41.2], BOSS: [55, 55, 58.27, 51.91],

  // вызывается каждый кадр: держит запас нот на 0.15 с вперёд
  update(level, volume) {
    const c = SFX.ctx;
    if (!c || c.state !== 'running') return;
    if (!this.out) { this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination); }
    const vol = this.on && SFX.on ? volume : 0;
    this.out.gain.setTargetAtTime(vol, c.currentTime, .3);
    if (!vol) { this.next = 0; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;   // после паузы не догоняем пропущенное
    while (this.next < c.currentTime + .15) {
      // уровень меняется только на сильной доле такта, чтобы не рвать ритм
      if (this.step % 16 === 0) this.level = level;
      this.play(this.step, this.next);
      this.next += 60 / (this.level === 3 ? 126 : 100) / 4;
      this.step++;
    }
  },

  play(step, t) {
    const s = step % 16, bar = (step / 16 | 0) % 4, L = this.level;
    const root = (L === 3 ? this.BOSS : this.ROOTS)[bar], minor = bar === 0 || bar === 3 || L === 3;
    if (s === 0) this.pad(root * 4, minor, t, L === 3 ? 1.9 : 2.4);
    if (L < 0) return;   // в меню ни барабанов, ни баса
    // бас
    const bass = [[0, 8], [0, 6, 8, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 2, 3, 6, 8, 10, 11, 14]][L];
    if (bass.includes(s)) this.note(root * (L > 1 && s % 8 === 6 ? 2 : 1), t, .22, 'sawtooth', .22, 420);
    // бочка, малый, тарелки
    if ([[], [0, 8, 10], [0, 7, 8, 10], [0, 4, 8, 12]][L].includes(s)) this.kick(t);
    if (L > 0 && (s === 4 || s === 12)) this.noise(t, .16, .22, 1700);
    if (L === 0 ? s % 8 === 4 : L === 1 ? s % 2 === 0 : true) this.noise(t, .04, s % 4 === 2 ? .09 : .045, 8000);
    // мелодия
    if (L === 2 && s % 2 === 0) { const arp = [1, 1.5, 2, minor ? 2.4 : 2.52]; this.note(root * 8 * arp[(s / 2 + bar) % 4], t, .12, 'square', .035, 2400); }
    if (L === 3 && (s === 0 || s === 3 || s === 10)) this.note(root * 8 * (s === 10 ? 1.414 : 1), t, .2, 'sawtooth', .09, 1800);
  },

  note(f, t, dur, type, vol, cut) {
    const c = SFX.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur);
  },
  pad(f, minor, t, dur) {
    const c = SFX.ctx;
    for (const m of [1, minor ? 1.189 : 1.26, 1.5]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = f * m; o.detune.value = m * 4;
      g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.06, t + .6); g.gain.linearRampToValueAtTime(.001, t + dur);
      o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur);
    }
  },
  kick(t) {
    const c = SFX.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
    g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + .23);
  },
  noise(t, dur, vol, freq) {
    const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = SFX.noise; f.type = freq > 4000 ? 'highpass' : 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + dur);
  },
};
