// WebGL-рендер на PixiJS: мир, спрайты, частицы, свет, bloom, ударные волны.
// Логика игры остаётся в game.js; сюда каждый кадр приходит снимок состояния.
const R = {
  hq: true,
  colCache: new Map(),

  init(view) {
    const res = Math.min(3, window.devicePixelRatio || 1); this.res = res;
    this.app = new PIXI.Application({ view, resizeTo: window, background: 0x55524c, resolution: res, autoDensity: true, antialias: false, autoStart: false, powerPreference: 'high-performance' });
    const L = n => { const c = new PIXI.Container(); c.name = n; return c; };
    this.world = L('world');
    this.ground = L('ground'); this.gDecal = new PIXI.Graphics(); this.gHaz = new PIXI.Graphics();
    // аттракционы лежат на земле; слой сплющен по высоте, чтобы круг вращался как лежащий диск
    this.gRide = new PIXI.Graphics(); this.rides = L('rides'); this.rides.scale.y = .72;
    this.shadows = L('shadows'); this.gRing = new PIXI.Graphics(); this.items = L('items');
    this.ents = L('ents'); this.ents.sortableChildren = true;
    this.fx = L('fx'); this.gFx = new PIXI.Graphics();
    this.glow = L('glow'); this.gAdd = new PIXI.Graphics(); this.gAdd.blendMode = PIXI.BLEND_MODES.ADD;
    this.world.addChild(this.ground, this.gRide, this.rides, this.gDecal, this.gHaz, this.shadows, this.gRing, this.items, this.ents, this.gFx, this.fx, this.glow, this.gAdd);
    this.app.stage.addChild(this.world);

    // текстуры-примитивы
    this.T = {
      px: this.tex(4, 4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); }),
      glow: PIXI.Texture.from(ART.lightSprite),
      shadow: this.tex(64, 24, x => { x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.ellipse(32, 12, 31, 11, 0, 0, 7); x.fill(); }),
      saw: this.tex(32, 32, x => { x.translate(16, 16); x.fillStyle = '#b8bcc0'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .3927, r = i % 2 ? 10 : 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.strokeStyle = '#120e0b'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#5a5f63'; x.beginPath(); x.arc(0, 0, 4.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-1, -9, 2, 4); }),
      boomer: this.tex(36, 36, x => { x.translate(18, 18); x.lineCap = 'round'; x.strokeStyle = '#120e0b'; x.lineWidth = 8; x.beginPath(); x.moveTo(-12, 10); x.lineTo(0, -10); x.lineTo(12, 10); x.stroke(); x.strokeStyle = '#c4581d'; x.lineWidth = 4.5; x.stroke(); x.strokeStyle = '#e8a060'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-10, 8); x.lineTo(0, -8); x.stroke(); }),
      flask: this.tex(16, 20, x => { x.fillStyle = '#cfe0d6'; x.fillRect(3, 4, 10, 14); x.strokeStyle = '#120e0b'; x.lineWidth = 1.3; x.strokeRect(3, 4, 10, 14); x.fillStyle = '#9dff4a'; x.fillRect(4, 10, 8, 7); x.fillStyle = '#5a5f63'; x.fillRect(5, 0, 6, 4); }),
      arrow: this.tex(36, 10, x => { x.strokeStyle = '#e0c890'; x.lineWidth = 2; x.beginPath(); x.moveTo(2, 5); x.lineTo(28, 5); x.stroke(); x.fillStyle = '#cfe8ff'; x.beginPath(); x.moveTo(34, 5); x.lineTo(26, 1); x.lineTo(26, 9); x.fill(); x.fillStyle = '#c4581d'; x.beginPath(); x.moveTo(2, 5); x.lineTo(0, 1); x.lineTo(7, 5); x.lineTo(0, 9); x.fill(); }),
      nut: this.tex(14, 14, x => { x.translate(7, 7); x.fillStyle = '#c9b48a'; x.strokeStyle = '#120e0b'; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(Math.cos(i * 1.047) * 5.8, Math.sin(i * 1.047) * 5.8); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#2a241c'; x.beginPath(); x.arc(0, 0, 2.2, 0, 7); x.fill(); }),
      med: this.tex(16, 14, x => { x.fillStyle = '#ece6d6'; x.fillRect(1, 1, 14, 12); x.strokeStyle = '#120e0b'; x.lineWidth = 1.2; x.strokeRect(1, 1, 14, 12); x.fillStyle = '#d0352a'; x.fillRect(6.5, 3, 3, 8); x.fillRect(4, 5.5, 8, 3); }),
      crate: this.tex(36, 30, x => { x.fillStyle = '#4b5a32'; x.fillRect(2, 2, 32, 26); x.strokeStyle = '#120e0b'; x.lineWidth = 1.6; x.strokeRect(2, 2, 32, 26); x.fillStyle = '#5f7040'; x.fillRect(3, 3, 30, 6); x.fillStyle = '#8a8f94'; for (const [a, b] of [[2, 2], [29, 2], [2, 23], [29, 23]]) x.fillRect(a, b, 5, 5); x.fillStyle = '#e8e2d0'; x.fillRect(12, 13, 12, 2); x.fillRect(17, 9, 2, 9); }),
    };
    const gem = (s, c) => this.tex(s * 2 + 4, s * 2 + 4, x => { const m = s + 2; x.fillStyle = c; x.beginPath(); x.moveTo(m, m - s); x.lineTo(m + s * .65, m); x.lineTo(m, m + s); x.lineTo(m - s * .65, m); x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1; x.stroke(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(m, m - s); x.lineTo(m + s * .65, m); x.lineTo(m, m); x.fill(); });
    this.T.gem1 = gem(4.5, '#5ff5e0'); this.T.gem2 = gem(5.5, '#5fb8ff'); this.T.gem5 = gem(7, '#b48cff'); this.T.gem40 = gem(10, '#ffcf3a');

    this.T.pick = {};
    const tx = k => PIXI.Texture.from('assets/icons/' + k + '.png');
    for (const k of ['heal', 'speed', 'rage', 'magnet', 'bomb']) this.T.pick[k] = tx('p_' + k);
    this.T.sawBig = tx('runes'); this.T.drone = tx('drone'); this.T.hook = tx('hook'); this.T.mine = tx('mines'); this.T.nut = tx('gold'); this.T.gem1 = this.T.gem2 = this.T.gem5 = tx('gem1'); this.gemHue(); this.T.gem40 = tx('gem40'); this.T.crate = tx('chest');
    this.propTex = {}; this.frameTex = {}; this.chunkSpr = new Map();
    this.pools = {};
    this.bloom = new PIXI.filters.AdvancedBloomFilter({ threshold: .72, bloomScale: .45, brightness: 1, blur: 4, quality: 4 });
    this.cm = new PIXI.ColorMatrixFilter(); this.cm.contrast(.12, false); this.cm.saturate(.12, true);
    this.shockF = new PIXI.filters.ShockwaveFilter([0, 0], { amplitude: 22, wavelength: 130, speed: 650, brightness: 1.08, radius: -1 }, 0);
    // фильтры по умолчанию рисуют мир в разрешении 1 — на телефоне всё мылится и «пикселит»; рендерим в полном разрешении экрана
    for (const f of [this.bloom, this.cm, this.shockF]) f.resolution = res;
    this.shockT = -1;
    this.applyFilters();
  },

  tex(w, h, fn) { const [c, x] = U.canvas(w * 2, h * 2); x.scale(2, 2); fn(x); const t = PIXI.Texture.from(c); t.baseTexture.setResolution?.(2); return t; },

  setQuality(hq) { this.hq = hq; if (this.world) this.applyFilters(); },   // сохранённая «экономная» ставится раньше, чем рендер запущен
  applyFilters() {
    const f = [];
    if (this.hq) f.push(this.bloom, this.cm);
    if (this.shockT >= 0) f.push(this.shockF);
    this.world.filters = f.length ? f : null;
    this.world.filterArea = f.length ? this.app.screen : null;
  },
  shock(sx, sy, amp = 22) { this.shockF.center = [sx, sy]; this.shockF.amplitude = amp; this.shockF.time = 0; this.shockT = 0; this.applyFilters(); },

  col(s) {
    let v = this.colCache.get(s); if (v) return v;
    if (s[0] === '#') v = [parseInt(s.slice(1), 16), 1];
    else { const p = s.match(/\(([^)]+)\)/)[1].split(',').map(Number); v = [(p[0] << 16) | (p[1] << 8) | p[2], p[3] ?? 1]; }
    this.colCache.set(s, v); return v;
  },

  // пул спрайтов: каждый кадр begin → get() сколько нужно → end прячет лишнее
  pool(name, layer, tex, blend) {
    let p = this.pools[name];
    if (!p) p = this.pools[name] = { list: [], n: 0, layer, tex, blend };
    return p;
  },
  // капкан: раскрытые зубастые челюсти, сработавший — сомкнутые
  drawTrap(g, z) {
    const a = z.done ? Math.max(0, Math.min(1, z.t * 1.7)) : 1, { x, y } = z, W = 20, H = 12;
    g.lineStyle(0); g.beginFill(0x000000, .35 * a); g.drawEllipse(x, y + 3, W + 5, H + 3); g.endFill();
    // цепь с колышком
    g.lineStyle(2.5, 0x3a3632, a); for (let i = 0; i < 3; i++) g.drawEllipse(x + W + 4 + i * 6, y + 2 + i * 2, 3.5, 2.5);
    const tooth = (tx, ty, dy) => { g.lineStyle(1.5, 0x14110e, a); g.beginFill(0xd8dde2, a); g.drawPolygon([tx - 3.5, ty, tx + 3.5, ty, tx, ty + dy]); g.endFill(); };
    if (z.done) {
      g.lineStyle(5, 0x14110e, a); g.moveTo(x - W, y); g.lineTo(x + W, y); g.lineStyle(2.5, 0x8a9096, a); g.moveTo(x - W, y); g.lineTo(x + W, y);
      for (let i = -2; i <= 2; i++) { tooth(x + i * 7, y, -13); tooth(x + i * 7 + 3.5, y - 8, 11); }
      return;
    }
    g.lineStyle(6, 0x14110e, a); g.drawEllipse(x, y, W, H); g.lineStyle(3, 0x9aa0a6, a); g.drawEllipse(x, y, W, H);
    for (let i = 1; i < 6; i++) { const an = i / 6 * Math.PI, tx = x + Math.cos(an) * W, ty = Math.sin(an) * H; tooth(tx, y - ty, 8); tooth(tx, y + ty, -8); }
    g.lineStyle(1.5, 0x14110e, a); g.beginFill(0x8a5a2a, a); g.drawEllipse(x, y, 6, 4); g.endFill(); g.lineStyle(0);
  },

  begin(name, layer, tex, blend) { const p = this.pool(name, layer, tex, blend); p.n = 0; return p; },
  get(p) {
    let s = p.list[p.n];
    if (!s) { s = new PIXI.Sprite(p.tex); s.anchor.set(.5); if (p.blend) s.blendMode = p.blend; p.layer.addChild(s); p.list.push(s); }
    s.visible = true; s.alpha = 1; s.tint = 0xffffff; s.rotation = 0; s.scale.set(1);
    p.n++; return s;
  },
  end(p) { for (let i = p.n; i < p.list.length; i++) p.list[i].visible = false; },

  frames(name) {
    name = ART.skinned(name);
    let f = this.frameTex[name]; if (f) return f;
    const sh = ART.sheets[name]; if (!sh) return null;
    const bt = PIXI.BaseTexture.from(sh.im, { mipmap: PIXI.MIPMAP_MODES.ON });
    const mk = b => [0, 1, 2, 3].map(i => new PIXI.Texture(b, new PIXI.Rectangle(sh.fw * i, 0, sh.fw, sh.fh)));
    const o = { base: mk(bt), fw: sh.fw, fh: sh.fh, _fl: null };
    Object.defineProperty(o, 'flash', { get() { return this._fl || (this._fl = mk(PIXI.BaseTexture.from(sh.flash))); } });
    return (this.frameTex[name] = o);
  },

  // осколки опыта по силе моба: зелёный, синий, фиолетовый, золотой — перекраска иконки сдвигом оттенка
  gemHue() {
    const im = new Image();
    im.onload = () => {
      const mk = (hue, sat, br) => { const [c, x] = U.canvas(im.width, im.height); x.filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${br})`; x.drawImage(im, 0, 0); return PIXI.Texture.from(c); };
      this.T.gem1 = mk(-50, 1.3, 1.05); this.T.gem2 = mk(75, 1.5, 1.1); this.T.gem5 = mk(100, 1.5, 1.1); this.T.gemG = mk(-150, 1.8, 1.25);
    };
    im.src = 'assets/icons/gem1.png';
  },
  propImg(type, im) { const k = 'img_' + type; return this.propTex[k] || (this.propTex[k] = PIXI.Texture.from(im)); },
  prop(type) {
    let t = this.propTex[type]; if (t) return t;
    const [c, x] = U.canvas(240, 220); x.scale(2, 2);
    ART.drawProp(x, { type, s: 0, x: 0, y: 0 }, 60, 90, 0);
    t = PIXI.Texture.from(c);
    return (this.propTex[type] = t);
  },

  // луна-парк: пол карусели, рельсы, лошадки, тележка и рубильники
  drawRides(rides, vis, t) {
    const g = this.gRide; g.clear();
    const floor = this.begin('ridefloor', this.rides, this.T.px), ent = this.begin('rideents', this.ents, this.T.px);
    const put = (name, x, y, w, z, flip = 1) => {
      const im = ART.img[name]; if (!im) return null;
      const s = this.get(ent); s.texture = this.propImg(name.slice(5), im); s.anchor.set(.5, .92); const k = w / im.width; s.scale.set(k * flip, k); s.position.set(x, y); s.zIndex = z ?? y; return s;
    };
    for (const r of rides) {
      if (!vis(r.x, r.y, 700)) continue;
      const live = r.on > 0, warn = r.wind > 0, blink = Math.sin(t * 22) > 0;
      if (r.kind === 'carousel') {
        const im = ART.img.prop_carousel, R0 = r.R;
        if (im) { const s = this.get(floor); s.texture = this.propImg('carousel', im); s.anchor.set(.5); s.scale.set(R0 * 2 / im.width); s.rotation = r.a; s.position.set(r.x, r.y / .72); s.alpha = .92; }
        const col = live || warn ? 0xff3a2a : r.cd > 0 ? 0x6a6458 : 0xffd23a;
        g.lineStyle(live || warn ? 6 : 3, col, warn ? (blink ? .95 : .35) : live ? .85 : .55); g.drawEllipse(r.x, r.y, R0 + 6, (R0 + 6) * .72); g.lineStyle(0);
        for (let i = 0; i < 6; i++) {
          const a = r.a + i * Math.PI / 3, x = r.x + Math.cos(a) * R0 * .76, y = r.y + Math.sin(a) * R0 * .76 * .72, bob = live ? Math.sin(t * 7 + i * 2) * 7 : 0;
          put('prop_horse', x, y - 6 - bob, 50, y, Math.sin(a) > 0 ? -1 : 1);
        }
      } else {
        const L = r.L;
        if (warn || live) { g.beginFill(0xff2a1a, warn ? (blink ? .28 : .1) : .08); g.drawRect(r.x - L, r.y - 40, L * 2, 80); g.endFill(); }
        for (let x = r.x - L; x <= r.x + L; x += 28) { g.beginFill(0x3a2a1c, .95); g.drawRect(x - 5, r.y - 24, 10, 48); g.endFill(); }
        for (const dy of [-15, 15]) { g.lineStyle(7, 0x14110e, 1); g.moveTo(r.x - L, r.y + dy); g.lineTo(r.x + L, r.y + dy); g.lineStyle(3, 0x9a9388, 1); g.moveTo(r.x - L, r.y + dy - 1); g.lineTo(r.x + L, r.y + dy - 1); g.lineStyle(0); }
        for (const x of [r.x - L, r.x + L]) { g.beginFill(0xc4581d, 1); g.drawRect(x - 6, r.y - 30, 12, 60); g.endFill(); }
        put('prop_coaster', r.x + r.cart, r.y + 24, 112, r.y + 24, r.dir);
      }
      put('prop_lever', r.lx, r.ly, 30);
    }
    this.end(floor); this.end(ent);
  },

  // ---------- кадр ----------
  draw(G, ox, oy, t, dt) {
    if (!this.world) return;
    const { SUPPLY, hero, E, PR, GEMS, CHESTS, HAZ, TL, FLIES, ALLY, BOLTS, boss, W8, S, W, H } = G;
    const rx = Math.round(ox), ry = Math.round(oy);
    this.world.position.set(-rx, -ry);
    const vis = (x, y, m) => x > ox - m && x < ox + W + m && y > oy - m && y < oy + H + m;

    // земля
    const C = ART.CHUNK, c0 = Math.floor(ox / C), c1 = Math.floor((ox + W) / C), r0 = Math.floor(oy / C), r1 = Math.floor((oy + H) / C);
    const seen = new Set(), props = [];
    if (this.ver !== ART.ver) { this.ver = ART.ver; for (const [, s] of this.chunkSpr) s.destroy({ texture: true, baseTexture: true }); this.chunkSpr.clear(); }
    // не больше одного нового участка за кадр: сначала видимые, потом соседние впрок
    let budget = 1;
    for (let i = c0 - 1; i <= c1 + 1; i++) for (let j = r0 - 1; j <= r1 + 1; j++) {
      for (const p of ART.props(i, j)) if (vis(p.x, p.y, 120) && !ART.cleared(p)) props.push(p);
      if (i < c0 || i > c1 || j < r0 || j > r1) continue;
      const key = i + ',' + j; seen.add(key);
      let s = this.chunkSpr.get(key);
      if (s) { s.visible = true; s.lastSeen = t; continue; }
      const ch = ART.chunk(i, j, budget > 0); if (!ch) continue;
      if (!ART.chunks.has(key)) continue;
      budget--;
      s = new PIXI.Sprite(PIXI.Texture.from(ch.c)); s.position.set(i * C, j * C); s.scale.set(C / ch.c.width); s.lastSeen = t;
      this.ground.addChild(s); this.chunkSpr.set(key, s);
    }
    if (budget > 0) { // прогрев соседей
      outer: for (let i = c0 - 1; i <= c1 + 1; i++) for (let j = r0 - 1; j <= r1 + 1; j++) if (!ART.chunks.has(i + ',' + j)) { ART.chunk(i, j); break outer; }
    }
    for (const [k, s] of this.chunkSpr) if (!seen.has(k)) { s.visible = false; if (this.chunkSpr.size > 24 && t - s.lastSeen > 3) { s.destroy({ texture: true, baseTexture: false }); this.chunkSpr.delete(k); } }

    this.drawRides(G.RIDES || [], vis, t);

    // декали
    const g = this.gDecal; g.clear();
    for (const d of FX.decals) {
      const a = Math.min(1, d.t / (d.life * .3));
      if (d.kind === 'crack') {
        g.lineStyle(3, 0x1e1a16, .85 * a);
        for (let i = 0; i < 9; i++) { const an = d.a + i * .698; g.moveTo(d.x, d.y); for (let j = 1; j < 5; j++) g.lineTo(d.x + Math.cos(an + Math.sin(j * 7 + i) * .3) * d.r * j / 4, d.y + Math.sin(an + Math.cos(j * 5 + i) * .3) * d.r * j / 4 * .7); }
        g.lineStyle(0);
      } else {
        const [c, al] = d.kind === 'blood' ? [0x3c1e14, .45] : d.kind === 'mud' ? [0x5a9628, .55] : [0x000000, .35];
        g.beginFill(c, al * a); g.drawEllipse(d.x, d.y, d.r, d.r * .6); g.endFill();
      }
    }

    // опасные зоны и предупреждение луча
    const gh = this.gHaz; gh.clear();
    for (const z of HAZ) {
      if (z.poison) {
        const a = Math.min(1, z.t * .8);
        gh.lineStyle(z.evo ? 3.5 : 2, z.evo ? 0xffd23a : z.mire ? 0x6dff7a : 0x8cff78, (z.evo ? .8 : .45) * a); gh.beginFill(z.evo ? 0x6a9a22 : z.mire ? 0x2a4a1c : 0x5a9a2a, (z.mire ? .5 : z.evo ? .45 : .38) * a); gh.drawEllipse(z.x, z.y, z.r, z.r * .65); gh.endFill(); gh.lineStyle(0);
        gh.beginFill(0xb4ff8c, .35 * a);
        for (let i = 0; i < (z.mire ? 14 : 4); i++) { const b = (t * .7 + i * 1.37) % 1, an = i * 2.4 + z.x, rr = z.r * .8 * ((i * .37) % 1); gh.drawCircle(z.x + Math.cos(an) * rr, z.y + Math.sin(an) * rr * .65, 2 + b * 4); }
        gh.endFill();
      } else if (z.acid) { gh.beginFill(0x9dff4a, Math.min(.4, z.t * .3)); gh.drawEllipse(z.x, z.y, z.r, z.r * .6); gh.endFill(); }
      else if (z.trap) this.drawTrap(gh, z);
      else if (z.press) {
        const k = 1 - Math.max(0, z.t) / z.life, a = z.t > 0 ? .25 + k * .5 : Math.max(0, .6 + z.t * 3);
        const lc = z.ice ? 0x8fd8ff : z.zap || z.bucket ? 0xffd23a : 0xff3a2a, fc = z.ice ? 0x5ab0ff : z.zap || z.bucket ? 0xffb030 : 0xff2a1a;
        gh.lineStyle(3, lc, a); gh.beginFill(fc, a * .25); gh.drawEllipse(z.x, z.y, z.r, z.r * .65); gh.endFill();
        if (z.t > 0) { gh.lineStyle(0); gh.beginFill(lc, .35); gh.drawEllipse(z.x, z.y, z.r * k, z.r * .65 * k); gh.endFill(); }
        gh.lineStyle(0);
      }
      else if (z.ring) {
        const a = z.wait > 0 ? .3 + .3 * Math.sin(t * 25) ** 2 : 1, from = z.gap + z.gw, to = z.gap - z.gw + Math.PI * 2;
        for (const [w, c, al] of [[22, 0xffe27a, .28], [5, 0xfff6c0, .95]]) { gh.lineStyle(w, c, al * a); gh.moveTo(z.x + Math.cos(from) * z.r, z.y + Math.sin(from) * z.r); gh.arc(z.x, z.y, z.r, from, to); }
        gh.lineStyle(0);
      }
      else if (z.anchor) {
        if (z.wait > 0) { gh.lineStyle(48, 0x8fd8ff, .14 + .18 * Math.sin(t * 25) ** 2); gh.moveTo(z.x, z.y); gh.lineTo(z.x + Math.cos(z.a) * z.len, z.y + Math.sin(z.a) * z.len); gh.lineStyle(0); }
        else if (z.hx !== undefined) {
          const c = Math.cos(z.a), s = Math.sin(z.a), pt = (along, side) => [z.hx + c * along - s * side, z.hy + s * along + c * side];
          gh.lineStyle(5, 0x5a626c, 1); gh.moveTo(z.x, z.y); gh.lineTo(...pt(-34, 0));
          gh.lineStyle(11, 0x1a1e24, 1); gh.moveTo(...pt(-34, 0)); gh.lineTo(...pt(14, 0)); gh.moveTo(...pt(-6, -28)); gh.lineTo(...pt(14, 0)); gh.lineTo(...pt(-6, 28)); gh.moveTo(...pt(-22, -14)); gh.lineTo(...pt(-22, 14));
          gh.lineStyle(5, 0x9fb4c8, 1); gh.moveTo(...pt(-34, 0)); gh.lineTo(...pt(14, 0)); gh.moveTo(...pt(-6, -28)); gh.lineTo(...pt(14, 0)); gh.lineTo(...pt(-6, 28)); gh.moveTo(...pt(-22, -14)); gh.lineTo(...pt(-22, 14)); gh.lineStyle(0);
        }
      }
      else if (z.fire) { gh.beginFill(z.crack ? 0xff7a1f : 0x9dff4a, Math.min(.45, z.t * .3)); gh.drawEllipse(z.x, z.y, z.r, z.r * .6); gh.endFill(); }
    }
    for (const e of E) if (e.weld && e.weld.t > 0) { const w = e.weld, a = .3 + (1 - w.t / .8) * .5; gh.lineStyle(14, 0xff7a1a, a * .35); gh.moveTo(e.x, e.y - 8); gh.lineTo(e.x + Math.cos(w.a) * 200, e.y - 8 + Math.sin(w.a) * 200); gh.lineStyle(2, 0xffd23a, a); gh.moveTo(e.x, e.y - 8); gh.lineTo(e.x + Math.cos(w.a) * 200, e.y - 8 + Math.sin(w.a) * 200); gh.lineStyle(0); }
    if (boss?.beam?.warn) { const b = boss.beam, x1 = b.x + Math.cos(b.a) * 900, y1 = b.y + Math.sin(b.a) * 900; gh.lineStyle(60, 0xffd23a, .12 + Math.abs(Math.sin(t * 20)) * .12); gh.moveTo(b.x, b.y); gh.lineTo(x1, y1); gh.lineStyle(0); }
    if (boss?.beam && !boss.beam.fired) {
      const b = boss.beam, x1 = b.x + Math.cos(b.a) * 1100, y1 = b.y + Math.sin(b.a) * 1100;
      gh.lineStyle(44, 0xff3c28, .2 + .3 * Math.sin(t * 30) ** 2); gh.moveTo(b.x, b.y); gh.lineTo(x1, y1);
      gh.lineStyle(2, 0xff5a3c, .9); gh.moveTo(b.x, b.y); gh.lineTo(x1, y1); gh.lineStyle(0);
    }

    // тени
    const ps = this.begin('shadow', this.shadows, this.T.shadow);
    for (const e of E) { if (!vis(e.x, e.y, 80)) continue; const s = this.get(ps); s.position.set(e.x, e.y + e.r * .55); s.scale.set(e.r * 1.05 / 31, e.r * .4 / 11); }
    if (S !== 'menu') { const s = this.get(ps); s.position.set(hero.x, hero.y + 9); s.scale.set(15 / 31, 5.5 / 11); }
    for (const w of ALLY) { const s = this.get(ps); s.position.set(w.x, w.y + 6); s.scale.set(.4, .3); s.alpha = .6; }
    this.end(ps);
    const gr = this.gRing; gr.clear();
    if (S !== 'menu') { gr.lineStyle(2.5, 0xff8c28, .85); gr.drawEllipse(hero.x, hero.y + 9, 22, 8); gr.lineStyle(0); }

    // предметы
    const pi = this.begin('items', this.items, this.T.gem1);
    for (const gm of GEMS) {
      if (!vis(gm.x, gm.y, 20)) continue;
      const s = this.get(pi);
      s.texture = gm.kind === 'gold' ? this.T.nut : this.T.pick[gm.kind] ? this.T.pick[gm.kind] : gm.v >= 40 ? this.T.gem40 : gm.v >= 12 ? (this.T.gemG || this.T.gem5) : gm.v >= 5 ? this.T.gem5 : gm.v >= 2 ? this.T.gem2 : this.T.gem1;
      s.position.set(gm.x, gm.y - gm.z - 4 - Math.sin(t * 4 + gm.x) * 1.5);
      const big = gm.kind === 'xp' ? (gm.v >= 40 ? 34 : gm.v >= 12 ? 26 : gm.v >= 5 ? 22 : gm.v >= 2 ? 18 : 15) : gm.kind === 'gold' ? 16 : 36;
      s.scale.set(big / 128);
    }
    for (const c of CHESTS) { const s = this.get(pi), pop = Math.min(1, c.t * 4), pul = 1 + Math.sin(c.t * 5) * .06; s.texture = this.T.crate; s.scale.set(64 / 128 * pop * pul * (1 + Math.max(0, .5 - c.t) )); s.position.set(c.x, c.y - 16 - Math.abs(Math.sin(c.t * 3)) * 6); }
    if (SUPPLY) { const s = this.get(pi), z = Math.max(0, 1 - SUPPLY.t / 1.4) * 320; s.texture = this.T.crate; s.scale.set(58 / 128); s.position.set(SUPPLY.x, SUPPLY.y - 14 - z); }
    this.end(pi);

    for (const f of ART.extra) if (vis(f.x, f.y, 120)) props.push(f);
    const snow = DATA.maps[ART.map].snow;

    // сущности по глубине
    const pp = this.begin('props', this.ents, this.T.px);
    for (const p of props) {
      const s = this.get(pp), im = ART.img['prop_' + p.type], fl = p.type === 'wreck' && p.s >= .5 ? -1 : 1;
      if (im) { s.texture = this.propImg(p.type, im); s.anchor.set(.5, .93); const k = ART.PROPW[p.type] / im.width, f2 = (p.type === 'sunkcar' || p.type === 'tree') && p.s >= .5 ? -1 : fl; s.scale.set(k * f2, k); }
      else { s.texture = this.prop(p.type); s.anchor.set(.5, 90 / 110); s.scale.set(.5 * fl, .5); }
      s.position.set(p.x, p.y); s.zIndex = p.y;
      if (snow && p.type !== 'barrel') s.tint = 0xcfe0ff;
      if (p.type === 'barrel' && Math.random() < dt * 14) FX.burst(p.x + U.rand(-6, 6), p.y - 48, 1, { c: ['#ffb347', '#ff6a1f', '#ffe08a'], min: 4, max: 18, up: 70, up0: 30, s: 3, life: .55, glow: true, grav: -60, drag: 1 });
    }
    this.end(pp);
    const pe = this.begin('enemies', this.ents, this.T.px);
    for (const e of E) {
      if (!vis(e.x, e.y, 140)) continue;
      if (e.type === 'xbarrel') { const im = ART.img.prop_xbarrel; if (!im) continue; const s = this.get(pe); s.texture = this.propImg('xbarrel', im); s.anchor.set(.5, .92); const k = 40 / im.width; s.scale.set(k, k); s.rotation = 0; s.position.set(e.x, e.y); s.zIndex = e.y; s.tint = e.fl > 0 ? 0xffffff : 0xffffff; continue; }
      const fr = this.frames(e.type); if (!fr) continue;
      const s = this.get(pe), f = (e.ph | 0) % 4;
      s.texture = (e.fl > 0 ? fr.flash : fr.base)[f]; s.anchor.set(.5, .9);
      const k = ART.SIZE[e.type] * (e.scale || 1) / fr.fh, flip = e.vx < 0 ? -1 : 1;
      // программная походка: шаг вверх-вниз, наклон корпуса; слизень сжимается
      const walk = e.stun > 0 ? 0 : 1, w = e.ph * 1.7, step = Math.abs(Math.sin(w));
      if (e.type === 'slime') { const q = 1 + Math.sin(w) * .1 * walk; s.scale.set(k * flip * e.sq * q, k / e.sq / q); s.rotation = 0; s.position.set(e.x, e.y + e.r * .55); }
      else { s.scale.set(k * flip * e.sq, k / e.sq); s.rotation = Math.sin(w) * .02 * walk; s.position.set(e.x, e.y + e.r * .55 - step * (e.type === 'cyclops' ? 3 : 1.5) * walk); }
      s.zIndex = e.y;
      if (e.rise > 0) { const q = 1 - e.rise / .9; s.scale.y *= q; s.alpha = .4 + q * .6; }
      if (e.charm > 0) s.tint = 0xffd0f0;
      if (e.ice && e.stun > 0) s.tint = 0x7cc8ff;   // вмёрз в лёд
    }
    this.end(pe);
    const ph = this.begin('hero', this.ents, this.T.px);
    if (S !== 'menu') {
      const atk = hero.atk > 0 && this.frames(hero.id + '_atk');
      const dsheet = !atk && hero.dir !== 'side' && this.frames(hero.id + '_' + hero.dir);
      const fr = atk || dsheet || this.frames(hero.id);
      if (fr) {
        const s = this.get(ph), k = ART.SIZE[hero.id] / fr.fh;
        let f = hero.moving ? ((hero.step / 1.6) | 0) % 4 : (dsheet ? 1 : 0);
        if (atk) f = hero.mainW === 'revolver' ? (hero.atk > hero.atkDur * .55 ? 0 : 1) : Math.min(3, ((1 - hero.atk / .42) * 4) | 0);
        const mv = hero.moving ? 1 : 0, w = hero.step * .9, step = Math.abs(Math.sin(w)), idle = Math.sin(t * 2.4) * .015 * (1 - mv);
        const face = atk ? (hero.atkFace || hero.face) : dsheet ? 1 : hero.face, mvb = atk ? 0 : mv;
        s.texture = fr.base[f]; s.anchor.set(.5, .9); s.scale.set(k * face * hero.sqx, k * hero.sqy * (1 - step * .03 * mvb + idle));
        s.rotation = Math.sin(w) * .03 * mvb;
        s.position.set(hero.x, hero.y + 9 - step * 2 * mvb); s.zIndex = hero.y; s.alpha = hero.inv > 0 && ((t * 24) | 0) % 2 ? .45 : 1;
      }
    }
    const fd = this.frames('drone');
    if (fd) for (const w of ALLY) { const s = this.get(ph), k = ART.SIZE.drone / fd.fw; s.texture = fd.base[(w.ph * .5 | 0) % 4]; s.anchor.set(.5, .9); s.scale.set(k * w.face, k); s.position.set(w.x, w.y - 4 + Math.sin(w.ph * .3) * 3); s.zIndex = w.y + 1; }
    this.end(ph);

    // оружие и снаряды
    const gf = this.gFx, ga = this.gAdd; gf.clear(); ga.clear();
    const m = W8.mace;
    const fh = this.frames('fx_hammer'), phm = this.begin('ham', this.fx, this.T.px);
    if (fh) for (const q of G.HAM) {
      const f = q.t < .12 ? 0 : q.t < .23 ? 1 : q.t < .45 ? 2 : 3, s = this.get(phm), k = 110 / fh.fh;
      s.texture = fh.base[f]; s.anchor.set(.5, .9); s.scale.set(k * q.face, k); s.position.set(q.x, q.y + 8);
      s.alpha = f === 3 ? Math.max(0, 1 - (q.t - .45) / .25) : .95;
    }
    this.end(phm);
    const pe2 = this.begin('espit', this.fx, this.T.px);
    for (const b of G.EP) { const s = this.get(pe2); s.tint = b.ball ? 0xff5a3a : 0x9dff4a; s.scale.set(b.ball ? 2.6 : 3); s.rotation = b.ball ? t * 9 : 0; s.position.set(b.x, b.y - b.z); }
    this.end(pe2);
    const pw = this.begin('proj', this.fx, this.T.px);
    if (W8.runes?.pts) for (const [px, py, a] of W8.runes.pts) { const s = this.get(pw); s.texture = this.T.sawBig; s.scale.set((W8.runes.evo ? 54 : 44) / 128); if (W8.runes.evo) s.tint = 0xffd770; s.position.set(px, py - 18 + Math.sin(t * 4 + a) * 3); s.rotation = t * 20; }
    for (const p of PR) {
      if (p.k === 'sickle') { const s = this.get(pw); s.texture = this.T.boomer; s.scale.set(p.evo ? .62 : .5); if (p.evo) s.tint = 0xffe08a; s.position.set(p.x, p.y - 6); s.rotation = p.rot; }
      else if (p.k === 'mine') { const s = this.get(pw); s.texture = this.T.mine; const bl = p.arm > 0 ? 1 : .95 + Math.sin(t * 10) * .05; s.scale.set(30 / 192 * bl); s.position.set(p.x, p.y); if (p.evo) s.tint = 0xffe08a; }
      else if (p.k === 'flask') { const s = this.get(pw); s.texture = this.T.flask; s.scale.set(.5); s.position.set(p.x, p.y - p.z); s.rotation = p.rot; }
      else if (p.k === 'hook') {
        const len = p.len * Math.min(1, (.28 - p.t) / .1);
        const s = this.get(pw); s.texture = this.T.hook; s.scale.set(38 / 128); if (p.evo) s.tint = 0xffd770; s.position.set(p.x + Math.cos(p.a) * len, p.y + Math.sin(p.a) * len); s.rotation = p.a + Math.PI * .25;
      }
      else if ((p.k === 'arrow' && p.nail) || p.k === 'tracer') continue;   // рисуются линиями ниже
      else if (p.k === 'arrow' && p.bullet) { const s = this.get(pw); s.texture = this.T.px; s.tint = p.evo ? 0xffc83a : 0xfff2b0; s.scale.set(p.evo ? 12 : 9, p.evo ? 1.8 : 1.1); if (p.evo && Math.random() < .5) FX.parts.push({ x: p.x, y: p.y, z: 22, vx: 0, vy: 0, vz: 0, t: .25, life: .25, c: '#ffd23a', s: 2.5, glow: true, grav: 0, drag: 0 }); s.position.set(p.x - Math.cos(p.a) * 14, p.y - Math.sin(p.a) * 14); s.rotation = p.a; }
      else if (p.k === 'arrow') { const s = this.get(pw); s.texture = this.T.arrow; s.scale.set(.5); s.position.set(p.x, p.y); s.rotation = p.a; if (p.evo) { s.tint = 0xffe08a; if (Math.random() < .6) FX.parts.push({ x: p.x, y: p.y, z: 0, vx: 0, vy: 0, vz: 0, t: .3, life: .3, c: '#ffd23a', s: 2.5, glow: true, grav: 0, drag: 0 }); } }
    }
    this.end(pw);
    for (const r of FX.rings) {
      const kk = 1 - r.t / r.life, rad = U.lerp(r.r0, r.r1, 1 - (1 - kk) ** 3), [c] = this.col(r.c);
      gf.lineStyle(r.w * (1 - kk) + 1, c, (1 - kk) * .9); gf.drawEllipse(r.x, r.y, rad, rad * .72);
    }
    gf.lineStyle(0);
    for (const e of E) if (e.ice && e.stun > 0 && vis(e.x, e.y, 40)) {   // ледяная глыба вокруг замёрзшего
      const w = e.r * 1.25, top = e.y - e.r * 2.5, bot = e.y + e.r * .6, q = [e.x - w, bot, e.x - w * 1.05, e.y - e.r, e.x - w * .35, top, e.x + w * .45, top + e.r * .35, e.x + w * 1.05, e.y - e.r * .7, e.x + w * .85, bot];
      gf.lineStyle(2, 0xeaffff, .9); gf.beginFill(0x8fd8ff, .34); gf.drawPolygon(q); gf.endFill(); gf.lineStyle(2, 0xffffff, .8); gf.moveTo(e.x - w * .6, e.y - e.r * .4); gf.lineTo(e.x - w * .25, top + e.r * .5); gf.lineStyle(0);
    }
    for (const e of E) if (!e.ice && e.stun > 0 && vis(e.x, e.y, 40)) { gf.beginFill(0xffe08a); for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; gf.drawRect(e.x + Math.cos(a) * 10 - 1.5, e.y - e.r * 2.4 + Math.sin(a) * 3, 3, 3); } gf.endFill(); }

    // молнии и луч
    if (W8.drone?.pts) for (const [px, py] of W8.drone.pts) { const s = this.get(pw); s.texture = this.T.drone; s.scale.set(34 / 128); if (W8.drone.evo) s.tint = 0xffd770; s.position.set(px, py + Math.sin(t * 7 + px) * 2); s.rotation = Math.sin(t * 5) * .08; }
    for (const p of PR) {
      if (p.k === 'arrow' && p.nail) {   // гвоздь: стержень и шляпка
        const c = Math.cos(p.a), s = Math.sin(p.a);
        ga.lineStyle(4, 0x231a12, .9); ga.moveTo(p.x - c * 9, p.y - s * 9); ga.lineTo(p.x + c * 7, p.y + s * 7);
        ga.lineStyle(2, p.evo ? 0xffd23a : 0xe8e2d4, 1); ga.moveTo(p.x - c * 8, p.y - s * 8); ga.lineTo(p.x + c * 7, p.y + s * 7);
        ga.lineStyle(3, p.evo ? 0xffd23a : 0xc8c0b0, 1); ga.moveTo(p.x - c * 8 - s * 3, p.y - s * 8 + c * 3); ga.lineTo(p.x - c * 8 + s * 3, p.y - s * 8 - c * 3);
      } else if (p.k === 'hook') {   // цепь: звенья вдоль броска
        const len = p.len * Math.min(1, (.28 - p.t) / .1), c = Math.cos(p.a), s = Math.sin(p.a);
        for (let q = 12; q < len - 14; q += 9) {
          const flat = (q / 9 | 0) % 2, x = p.x + c * q, y = p.y + s * q;
          ga.lineStyle(flat ? 5 : 8, 0x1c130c, .95); ga.moveTo(x - c * 4, y - s * 4); ga.lineTo(x + c * 4, y + s * 4);
          ga.lineStyle(flat ? 2 : 4, p.evo ? 0xffd770 : 0xa8896a, 1); ga.moveTo(x - c * 3, y - s * 3); ga.lineTo(x + c * 3, y + s * 3);
        }
      } else if (p.k === 'ice') {   // заряд долетел, из земли выросли кристаллы
        const fade = Math.min(1, p.t / .25), grow = Math.min(1, (.7 - p.t) / .12);
        if (p.t > .55) { ga.lineStyle(7, 0x6fc8ff, .55); ga.moveTo(p.x0, p.y0); ga.lineTo(p.x, p.y - 8); ga.lineStyle(2.5, 0xeaffff, 1); ga.moveTo(p.x0, p.y0); ga.lineTo(p.x, p.y - 8); }
        gf.lineStyle(0); gf.beginFill(0xbfefff, .3 * fade); gf.drawEllipse(p.x, p.y, p.R * grow, p.R * .72 * grow); gf.endFill();
        const n = p.evo ? 11 : 8;
        for (let i = 0; i < n; i++) {
          const a = p.spin + i * 6.283 / n, k = i % 2 ? .5 : .88, x = p.x + Math.cos(a) * p.R * k, y = p.y + Math.sin(a) * p.R * k * .72, hh = (i % 3 ? 26 : 38) * grow, ww = 7;
          gf.lineStyle(1.5, 0x2f6f9f, fade); gf.beginFill(0xbfefff, .92 * fade); gf.drawPolygon([x - ww, y, x + Math.cos(a) * 7, y - hh, x + ww, y]); gf.endFill();
          gf.lineStyle(2, 0xffffff, fade); gf.moveTo(x - 1, y - 2); gf.lineTo(x + Math.cos(a) * 6, y - hh * .85);
        }
        gf.lineStyle(0);
      } else if (p.k === 'tracer') {   // очередь квадрокоптера
        ga.lineStyle(2, p.evo ? 0xffd23a : 0x9fe8ff, Math.min(1, p.t / .06)); ga.moveTo(p.x, p.y); ga.lineTo(p.x2, p.y2);
      }
    }
    for (const b of BOLTS) {
      for (const [w, c, al] of b.evo ? [[16, 0xb878ff, .5], [8, 0xffd23a, .55], [3.5, 0xfffbe0, 1]] : [[b.big ? 14 : 8, 0x78b4ff, .45], [b.big ? 4 : 2.5, 0xf0f8ff, 1]]) {
        ga.lineStyle(w, c, al);
        b.pts.forEach((q, i) => { const j = i && i < b.pts.length - 1 ? U.rand(-8, 8) : 0; i ? ga.lineTo(q[0] + j, q[1] + j) : ga.moveTo(q[0], q[1]); });
      }
    }
    if (boss?.beam?.fired) {
      const b = boss.beam, x1 = b.x + Math.cos(b.a) * 1100, y1 = b.y + Math.sin(b.a) * 1100;
      ga.lineStyle(46, 0xffc83c, .5); ga.moveTo(b.x, b.y); ga.lineTo(x1, y1); ga.lineStyle(14, 0xfff6c0, 1); ga.moveTo(b.x, b.y); ga.lineTo(x1, y1);
    }
    ga.lineStyle(0);

    // частицы
    const pp2 = this.begin('parts', this.fx, this.T.px), pg = this.begin('pglow', this.glow, this.T.glow, PIXI.BLEND_MODES.ADD);
    for (const p of FX.parts) {
      if (!vis(p.x, p.y, 40)) continue;
      const a = Math.min(1, p.t / (p.life * .5)), [c] = this.col(p.c);
      const s = this.get(pp2); s.tint = c; s.alpha = a; s.scale.set(p.s / 4); s.position.set(p.x, p.y - p.z);
      if (p.glow) { const q = this.get(pg); q.tint = c; q.alpha = a * .32; q.scale.set(p.s * 4 / 128); q.position.set(p.x, p.y - p.z); }
    }
    this.end(pp2); this.end(pg);
    // пыль
    const pd = this.begin('dust', this.fx, this.T.px);
    for (const f of FLIES) { const s = this.get(pd); s.tint = 0xe8dcc0; s.alpha = .25 + Math.sin(t * 2 + f.ph) * .15; s.scale.set(.5); s.position.set(f.x, f.y); }
    this.end(pd);

    // свет: мягкие цветные пятна поверх дневной сцены
    const lights = [];
    for (const p of props) { const Lt = ART.propLight(p, t); if (Lt) { const fl = p.type === 'barrel' ? 1 + Math.sin(t * 13 + p.s * 9) * .05 : 1; lights.push([p.x + (Lt.dx || 0), p.y + Lt.y, Lt.r * fl, Lt.c]); } }
    if (W8.runes?.pts) for (const [px, py] of W8.runes.pts) lights.push([px, py - 18, W8.runes.evo ? 90 : 60, W8.runes.evo ? 'rgba(255,200,80,.6)' : 'rgba(255,190,140,.38)']);
    for (const p of PR) if (p.evo) lights.push([p.x, p.y, 70, 'rgba(255,210,90,.6)']);

    if (S !== 'menu' && Object.values(W8).some(w => w.evo)) lights.push([hero.x, hero.y - 10, 90 + Math.sin(t * 4) * 10, 'rgba(255,200,80,.45)']);
    for (const b of G.EP) lights.push([b.x, b.y - b.z, 50, 'rgba(157,255,74,.6)']);
    for (const p of PR) if (p.bullet) lights.push([p.x, p.y, p.evo ? 60 : 40, p.evo ? 'rgba(255,200,80,.8)' : 'rgba(255,220,120,.7)']);
    if (W8.flamer?.a !== undefined && G.E.some(e => !e.dead && Math.hypot(e.x - hero.x, e.y - hero.y) < 260)) { const a = W8.flamer.a; lights.push([hero.x + Math.cos(a) * 70, hero.y - 10 + Math.sin(a) * 70, 120, 'rgba(255,150,60,.55)']); }
    for (const p of PR) if (p.k === 'flask') lights.push([p.x, p.y - p.z, 60, 'rgba(140,255,90,.5)']); else if (p.k === 'arrow') lights.push([p.x, p.y, 40, 'rgba(200,240,255,.35)']); else if (p.k === 'mine' && p.arm <= 0) lights.push([p.x, p.y - 4, 26 + Math.sin(t * 10) * 6, 'rgba(255,60,40,.55)']);
    for (const e of E) { if (e.elite) lights.push([e.x, e.y - e.r, e.r * 3.4 + Math.sin(t * 5) * 4, e.elite.col]); if (e.boss) lights.push([e.x, e.y - e.r * 2.1, 200, 'rgba(255,200,60,.5)']); }
    if (boss?.beam?.fired) for (let i = 0; i < 10; i++) lights.push([boss.beam.x + Math.cos(boss.beam.a) * i * 110, boss.beam.y + Math.sin(boss.beam.a) * i * 110, 110, 'rgba(255,220,90,.38)']);
    for (const z of HAZ) if (z.poison) lights.push([z.x, z.y, z.r * 1.1, z.evo ? 'rgba(230,255,110,.16)' : 'rgba(120,255,90,.14)']); else if (z.fire) lights.push([z.x, z.y, 50, z.crack ? 'rgba(255,140,50,.4)' : 'rgba(157,255,74,.35)']);
    for (const c of CHESTS) lights.push([c.x, c.y - 10, 150 + Math.sin(c.t * 5) * 20, 'rgba(255,210,90,.6)']);
    for (const gm of GEMS) if (DATA.pickups[gm.kind]) { const n = parseInt(DATA.pickups[gm.kind].col.slice(1), 16); lights.push([gm.x, gm.y - 8, 40, `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},.3)`]); } // неяркий, чтобы не засвечивать картинку
    if (GEMS.length < 200) for (const gm of GEMS) if (gm.kind === 'xp') lights.push([gm.x, gm.y - 6, 26, 'rgba(95,245,224,.4)']);
    for (const w of ALLY) lights.push([w.x, w.y - 18, 60, 'rgba(255,90,60,.35)']);
    for (const b of BOLTS) { const q = b.pts[b.pts.length - 1]; lights.push([q[0], q[1], b.big ? 120 : 80, 'rgba(170,215,255,.45)']); }
    if (S !== 'menu' && hero.id === 'tesla') lights.push([hero.x - 11 * hero.face, hero.y - 42, 80, 'rgba(130,200,255,.45)']);
    for (const l of TL) lights.push([l.x, l.y, l.r * (l.t / l.life), l.c]);
    const pl = this.begin('lights', this.glow, this.T.glow, PIXI.BLEND_MODES.ADD);
    for (const [x, y, r, c] of lights) {
      if (!vis(x, y, r)) continue;
      const [cc, al] = this.col(c), s = this.get(pl);
      s.tint = cc; s.alpha = al * .55; s.scale.set(r * 1.6 / 256, r * 1.3 / 256); s.position.set(x, y);
    }
    this.end(pl);

    // ударная волна
    if (this.shockT >= 0) { this.shockT += dt; this.shockF.time = this.shockT; if (this.shockT > .8) { this.shockT = -1; this.applyFilters(); } }
    this.app.render();
  },
};
window.RND = R;
