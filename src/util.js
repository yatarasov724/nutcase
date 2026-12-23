// Общие хелперы, сид-рандом и синтез звука
const U = {
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  lerp: (a, b, t) => a + (b - a) * t,
  rand: (a, b) => a + Math.random() * (b - a),
  pick: arr => arr[(Math.random() * arr.length) | 0],
  dist2: (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
  fmt: s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'),
  // детерминированный rng для генерации мира
  seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  },
  hash: (x, y) => ((x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995) >>> 0,
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; },
  vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} },
};

// Маленький синтезатор звуков на WebAudio — без файлов
const SFX = {
  ctx: null, master: null, noise: null, on: true, last: {},
  // iPhone: WebAudio молчит при беззвучном режиме и пока контекст «спит» — будим на каждом касании
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this._el) {
      // короткая тишина через <audio> переводит iOS в режим «воспроизведение», и звук идёт даже с выключенным звонком
      const n = 2205, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      this._el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); this._el.setAttribute('playsinline', ''); this._el.loop = true; this._el.volume = .01;
    }
    if (this._el.paused) this._el.play().catch(() => {});
  },
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.35; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    } catch (e) { this.ctx = null; }
  },
  // ограничиваем частоту одинаковых звуков, чтобы не было каши
  gate(name, gap) { const t = performance.now(); if (this.last[name] && t - this.last[name] < gap) return false; this.last[name] = t; return true; },
  tone(f, dur, type = 'sine', vol = 0.3, slide = 0) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur);
  },
  burst(dur, vol = 0.3, freq = 1200, q = 1) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur);
  },
  // щелчки меню: глухие и тихие, чтобы не путались с подбором опыта и гаек
  ui() { if (this.gate('ui', 60)) this.tone(196, 0.07, 'sine', 0.09, 0.75); },
  hit() { if (this.gate('hit', 45)) { this.burst(0.07, 0.25, U.rand(900, 1600), 2); this.tone(U.rand(140, 180), 0.06, 'square', 0.06, 0.5); } },
  swing() { if (this.gate('swing', 90)) this.burst(0.16, 0.12, 600, 0.7); },
  gem(combo) { if (this.gate('gem', 30)) this.tone(520 * Math.pow(1.06, Math.min(combo, 24)), 0.09, 'sine', 0.12); },
  kill() { if (this.gate('kill', 60)) this.burst(0.12, 0.15, 400, 1); },
  hurt() { this.tone(110, 0.25, 'sawtooth', 0.25, 0.5); this.burst(0.2, 0.2, 300, 1); },
  level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.18), i * 70)); },
  slam() { this.tone(70, 0.6, 'sine', 0.6, 0.4); this.burst(0.5, 0.5, 200, 0.5); },
  bell() { if (this.gate('bell', 200)) { this.tone(880, 0.8, 'sine', 0.12); this.tone(1320, 0.6, 'sine', 0.06); } },
  chest() { [392, 494, 587, 784, 988].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.16), i * 90)); },
  beam() { this.tone(300, 0.6, 'sawtooth', 0.12, 2.5); },
  boss() { this.tone(55, 1.4, 'sawtooth', 0.3, 0.8); this.tone(82, 1.4, 'sawtooth', 0.2, 0.8); },
};
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, () => { if (SFX.on) SFX.unlock(); }, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (document.hidden && SFX._el) SFX._el.pause(); });

// счётчик загрузки для заставки
const LOAD = { total: 0, done: 0, cb: null,
  track(im) { this.total++; const f = () => { im.removeEventListener('load', f); im.removeEventListener('error', f); this.done++; if (this.cb) this.cb(); }; im.addEventListener('load', f); im.addEventListener('error', f); return im; },
  get p() { return this.total ? this.done / this.total : 0; } };
