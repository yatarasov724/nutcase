// Графика: спрайт-листы из assets/sprites, процедурные руины, декор и свет.
// Спрайт-лист = 4 кадра ходьбы в ряд, кадры квадратные, нарисованы вдвое крупнее (2:1).
// Замена на ИИ-арт: положи PNG с тем же именем и той же раскладкой.
const ART = {
  CHUNK: 512,
  chunks: new Map(),
  sheets: {},
  lightSprite: null,
  glowCache: {},
  NAMES: ['bulldozer', 'acid', 'soyka', 'tesla', 'baryga', 'gul', 'rat', 'marauder', 'slime', 'cyclops', 'drone', 'fx_hammer', 'toad', 'leech', 'drowned', 'mother', 'robot', 'welder', 'bomber', 'crane', 'shade', 'lineman', 'blind', 'driver', 'frost', 'docker', 'walrus', 'icerat', 'captain', 'lurker', 'stalker', 'sparker', 'hound', 'dispatcher', 'jester', 'juggler', 'strongman', 'director', ...['bulldozer', 'acid', 'soyka', 'tesla', 'baryga'].flatMap(h => [h + '_up', h + '_down', h + '_atk'])],
  // размер кадра в игровых пикселях (= размер в рисовальщике)
  SIZE: { shade: 80, lineman: 80, blind: 96, driver: 220, robot: 80, welder: 76, bomber: 66, crane: 230, toad: 66, leech: 56, drowned: 84, mother: 200, bulldozer: 96, acid: 84, soyka: 84, tesla: 86, baryga: 92, gul: 66, rat: 64, marauder: 76, slime: 70, lurker: 76, stalker: 70, sparker: 92, hound: 62, dispatcher: 215, jester: 72, juggler: 80, strongman: 92, director: 225, cyclops: 170, drone: 46, frost: 76, docker: 84, walrus: 92, icerat: 58, captain: 210 },

  init() {
    const [c, x] = U.canvas(256, 256);
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.75)');
    g.addColorStop(0.7, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    this.lightSprite = c;
    for (const n of this.NAMES) this.loadSheet(n);
    for (const k of ['tile_asphalt', 'tile_dirt', 'tile_mud', 'tile_water', 'tile_concrete', 'tile_plate', 'tile_metro', 'tile_snow', 'tile_ice', 'tile_park', 'tile_sawdust', 'prop_xbarrel', 'prop_train', 'prop_generator', 'prop_horse', 'prop_lever', 'prop_coaster', 'prop_carousel', ...this.PROPS.map(p => 'prop_' + p)]) {
      const im = LOAD.track(new Image());
      im.onload = () => { this.img[k] = im; if (k.startsWith('tile')) { this.chunks.clear(); this.ver++; } };
      im.src = 'assets/sprites/' + k + '.png';
    }
  },
  img: {}, ver: 0,
  PROPS: ['barrel', 'radbarrel', 'crystal', 'wreck', 'lamp', 'tires', 'block', 'tree', 'pipe', 'sunkcar', 'reeds', 'wbarrel', 'logshroom', 'sign', 'lathe', 'pipes', 'cabinet', 'pallets', 'slamp', 'bench', 'turnstile', 'pillar', 'junk', 'booth', 'tent', 'popcorn', 'bumper', 'stall', 'garland'],
  map: 'suburb',
  setMap(id) { if (this.map === id) return; this.map = id; this.chunks.clear(); this.propCache.clear(); this.ver++; },
  // вода в топях: та же функция шума, что рисует воду на земле
  // конвейеры на заводе: горизонтальные ленты через каждые 3 участка по вертикали, направление чередуется
  BELT_W: 84,
  belt(x, y) {
    if (this.map !== 'factory') return 0;
    const S = this.CHUNK, cy = Math.floor(y / S); if (((cy % 3) + 3) % 3 !== 1) return 0;
    const cx = Math.floor(x / S); if (U.hash(cx, cy) % 5 === 0) return 0;
    const yc = cy * S + S * .5; if (Math.abs(y - yc) > this.BELT_W / 2) return 0;
    return (((cy / 3) | 0) % 2 ? 1 : -1) * 95;
  },
  // рельсы в подземке: горизонтальные пути через каждые 3 участка
  rail(y) {
    if (this.map !== 'metro') return null;
    const S = this.CHUNK, cy = Math.floor(y / S); if (((cy % 3) + 3) % 3 !== 1) return null;
    const yc = cy * S + S * .5; return Math.abs(y - yc) < 52 ? yc : null;
  },
  drawRails(x, cy, S) {
    if (((cy % 3) + 3) % 3 !== 1) return;
    const yc = S * .5;
    x.fillStyle = '#16140f'; x.fillRect(0, yc - 56, S, 112);
    x.fillStyle = '#2a2620'; x.fillRect(0, yc - 48, S, 96);
    for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(90,84,72,.5)' : 'rgba(0,0,0,.35)'; x.fillRect(Math.random() * S, yc - 48 + Math.random() * 96, 3, 3); }
    for (let i = 8; i < S; i += 34) { x.fillStyle = '#3a2a1c'; x.fillRect(i, yc - 40, 18, 80); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(i + 14, yc - 40, 4, 80); }
    for (const ry of [yc - 26, yc + 22]) { x.fillStyle = '#5a5650'; x.fillRect(0, ry, S, 6); x.fillStyle = '#a8a090'; x.fillRect(0, ry, S, 2); }
    // жёлтая полоса края платформы
    for (const ey of [yc - 62, yc + 56]) { x.fillStyle = '#c9a227'; x.fillRect(0, ey, S, 6); }
  },
  ice(x, y) { return this.map === 'port' && this.noise(x / 340 + 9, y / 340 + 4) > .54; },
  extra: [],  // то, что ставит сама игра: горящие бочки в порту
  water(x, y) { return this.map === 'swamp' && this.noise(x / 340 + 9, y / 340 + 4) > .52; },
  PROPW: { booth: 70, tent: 128, popcorn: 72, bumper: 80, stall: 94, garland: 70, generator: 116, slamp: 26, bench: 92, turnstile: 70, pillar: 44, junk: 96, lathe: 120, pipes: 100, cabinet: 58, pallets: 96, tree: 92, pipe: 66, sunkcar: 120, reeds: 46, wbarrel: 64, logshroom: 74, sign: 40, barrel: 34, radbarrel: 38, crystal: 58, wreck: 132, lamp: 54, tires: 42, block: 52 },

  loadSheet(n) {
    const im = LOAD.track(new Image());
    im.onload = () => {
      const fh = im.naturalHeight, fw = im.naturalWidth / 4;
      // белая «вспышка» для попаданий — создаётся только когда понадобится (экономит память на героях)
      const sh = { im, fw, fh, _f: null };
      Object.defineProperty(sh, 'flash', { get() { if (!this._f) { const [w, wx] = U.canvas(im.naturalWidth, fh); wx.drawImage(im, 0, 0); wx.globalCompositeOperation = 'source-atop'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, w.width, fh); this._f = w; } return this._f; } });
      this.sheets[n] = sh;
      if (this.onSheet) this.onSheet(n);
    };
    im.src = 'assets/sprites/' + n + '.png';
  },

  skin: null,
  // имя листа с учётом купленного костюма; листы костюма грузятся, только когда понадобились
  asked: {},
  skinned(name) {
    const k = this.skin;
    if (!k) return name;
    const [hero, part] = name.split('_');
    if (hero !== k.hero || (part && !['up', 'down', 'atk'].includes(part))) return name;
    const key = hero + '_' + k.id + (part ? '_' + part : '');
    if (this.sheets[key]) return key;
    if (!this.asked[key]) { this.asked[key] = 1; this.loadSheet(key); }
    return name;
  },

  // кадр листа: ступни в точке (sx, sy), размер S игровых пикселей
  frame(x, name, f, sx, sy, S, flip = 1, flash = false, sqx = 1, sqy = 1) {
    name = this.skinned(name);
    const sh = this.sheets[name];
    if (!sh) { x.fillStyle = '#888'; x.beginPath(); x.arc(sx, sy - S * .3, S * .2, 0, 7); x.fill(); return; }
    x.save(); x.translate(sx, sy); x.scale(flip * sqx, sqy);
    x.drawImage(flash ? sh.flash : sh.im, sh.fw * (f % 4), 0, sh.fw, sh.fh, -S / 2, -S * .9, S, S);
    x.restore();
  },

  glow(color) {
    if (this.glowCache[color]) return this.glowCache[color];
    const [c, x] = U.canvas(128, 128);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return (this.glowCache[color] = c);
  },

  noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => (U.hash(a, b) % 1000) / 1000, s = t => t * t * (3 - 2 * t);
    return U.lerp(U.lerp(h(xi, yi), h(xi + 1, yi), s(xf)), U.lerp(h(xi, yi + 1), h(xi + 1, yi + 1), s(xf)), s(yf));
  },

  // ---------- мир: асфальт, трещины, разметка, щебень, трава ----------
  // декор участка — дёшево, без рисования
  propCache: new Map(),
  props(cx, cy) {
    const key = cx + ',' + cy;
    let pr = this.propCache.get(key);
    if (pr) return pr;
    const S = this.CHUNK, r = U.seeded(U.hash(cx, cy) + 913 + (this.map === 'swamp' ? 77 : this.map === 'factory' ? 151 : this.map === 'metro' ? 233 : this.map === 'port' ? 311 : this.map === 'night' ? 401 : this.map === 'park' ? 509 : 0)), wx = cx * S, wy = cy * S;
    pr = [];
    const add = (type, n) => { for (let i = 0; i < n; i++) pr.push({ type, x: wx + 40 + r() * (S - 80), y: wy + 40 + r() * (S - 80), s: r() }); };
    if (cx || cy) {
      const L = DATA.maps[this.map].props, ch = [.4, .25, .22, .3, .25, .35, .3];
      L.forEach((t, k) => { if (r() < ch[k]) add(t, 1); });
      if (this.map === 'swamp' && r() < .5) add('reeds', 1);
      if (this.map === 'suburb' && r() < .3) add('mushroom', 2);
      if (this.map === 'swamp') pr = pr.filter(p => !this.water(p.x, p.y) || p.type === 'reeds');
      if (this.map === 'metro') pr = pr.filter(p => !this.rail(p.y) && !this.rail(p.y - 40) && !this.rail(p.y + 40));
      if (this.map === 'factory') pr = pr.filter(p => !this.belt(p.x, p.y) && !this.belt(p.x, p.y - 40) && !this.belt(p.x, p.y + 30));
      // твёрдые не наезжают друг на друга, чтобы в стыке нельзя было застрять
      pr = pr.filter((p, n) => { const a = this.SOLID[p.type]; return !a || !pr.slice(0, n).some(q => { const b = this.SOLID[q.type]; return b && Math.hypot((p.x - q.x) / (a[0] + b[0] + 30), (p.y - q.y) / (a[1] + b[1] + 30)) < 1; }); });
    }
    this.propCache.set(key, pr);
    if (this.propCache.size > 400) this.propCache.delete(this.propCache.keys().next().value);
    return pr;
  },

  // крупные предметы твёрдые: овал у основания [полуширина, полувысота]; трава и грибы проходимы
  SOLID: { booth: [24, 13], tent: [50, 20], popcorn: [26, 12], bumper: [34, 15], stall: [40, 13], garland: [7, 5], generator: [50, 18], wreck: [56, 20], sunkcar: [48, 18], lathe: [50, 18], pipes: [42, 16], pallets: [40, 18], junk: [40, 16], bench: [40, 12], logshroom: [32, 13], turnstile: [28, 14], wbarrel: [26, 13], crystal: [24, 13], pipe: [24, 14], block: [22, 12], cabinet: [22, 12], tires: [18, 11], pillar: [16, 11], radbarrel: [15, 10], barrel: [14, 9], tree: [12, 8], lamp: [8, 6], slamp: [8, 6], sign: [7, 5] },
  cleared: () => false,  // декор, который убран из-под аттракционов: задаёт игра
  // выталкивает круг радиуса r из предметов; возвращает предмет, в который упёрлись
  collide(o, r) {
    const S = this.CHUNK, m = 80; let hit = null;
    const near = this.extra.slice();
    for (let i = Math.floor((o.x - m) / S); i <= Math.floor((o.x + m) / S); i++) for (let j = Math.floor((o.y - m) / S); j <= Math.floor((o.y + m) / S); j++) near.push(...this.props(i, j));
    for (const p of near) {
      const f = this.SOLID[p.type]; if (!f || this.cleared(p)) continue;
      const rx = f[0] + r, ry = f[1] + r * .6, cy = p.y - f[1] * .6;
      let nx = (o.x - p.x) / rx, ny = (o.y - cy) / ry; const d = Math.hypot(nx, ny);
      if (d >= 1) continue;
      if (d < 1e-4) { nx = 0; ny = 1; } else { nx /= d; ny /= d; }
      o.x = p.x + nx * rx; o.y = cy + ny * ry; hit = p;
    }
    return hit;
  },

  // холст земли участка; gen=false — только из кэша, без рисования
  chunk(cx, cy, gen = true) {
    const key = cx + ',' + cy;
    let ch = this.chunks.get(key);
    if (ch) return ch;
    if (!gen) return null;
    const S = this.CHUNK, r = U.seeded(U.hash(cx, cy) + 7);
    const wx = cx * S, wy = cy * S;
    const [ta, tb] = DATA.maps[this.map].tiles, tiled = this.img[ta] && this.img[tb], sw = this.map === 'swamp';
    const [c, x] = U.canvas(S, S);
    if (tiled) {
      const pat = im => { const p = x.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0])); return p; };
      x.fillStyle = pat(this.img[ta]); x.fillRect(0, 0, S, S);
      // земля с травой пятнами по шуму
      const [d, dx] = U.canvas(S, S);
      const dp = dx.createPattern(this.img[tb], 'repeat'); dp.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0]));
      dx.fillStyle = dp; dx.fillRect(0, 0, S, S);
      const n0 = 34, [mc, mx] = U.canvas(n0, n0), md = mx.createImageData(n0, n0);
      for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) {
        const v = this.noise((wx + (i - 1) * S / (n0 - 2)) / 340 + 9, (wy + (j - 1) * S / (n0 - 2)) / 340 + 4);
        md.data[(j * n0 + i) * 4 + 3] = Math.max(0, Math.min(255, (v - (sw ? .52 : .5)) * 255 * (sw || this.map === 'port' ? 9 : 5)));
      }
      mx.putImageData(md, 0, 0);
      dx.globalCompositeOperation = 'destination-in'; dx.imageSmoothingEnabled = true; dx.imageSmoothingQuality = 'high';
      dx.drawImage(mc, 1, 1, n0 - 2, n0 - 2, 0, 0, S, S);
      x.drawImage(d, 0, 0, S, S);
    } else {
    // земля и асфальт
    x.fillStyle = '#6b6152'; x.fillRect(0, 0, S, S);
    // базовый слой рисуем в маленький холст и растягиваем со сглаживанием — без «клеточек»
    const cell = 16, n0 = S / cell, [sc, sx] = U.canvas(n0 + 2, n0 + 2);
    for (let gy = -1; gy <= n0; gy++) for (let gx = -1; gx <= n0; gx++) {
      const n = this.noise((wx + gx * cell) / 300, (wy + gy * cell) / 300), j = (U.hash(wx / cell + gx, wy / cell + gy) % 10);
      const v = n > .45 ? 92 + j : 104 + j;
      sx.fillStyle = n > .45 ? `rgb(${v},${v},${v + 3})` : `rgb(${v + 6},${v - 4},${v - 22})`;
      sx.fillRect(gx + 1, gy + 1, 1, 1);
    }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(sc, 1, 1, n0, n0, 0, 0, S, S);
    // зерно асфальта
    for (let i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'; x.fillRect(r() * S, r() * S, 1.5, 1.5); }
    }
    if (this.map === 'factory') this.drawBelt(x, cx, cy, S);
    if (this.map === 'metro') this.drawRails(x, cy, S);
    // разметка дороги в некоторых чанках
    if (!sw && this.map !== 'factory' && this.map !== 'metro' && this.map !== 'port' && this.map !== 'park' && Math.abs(cy) % 3 === 1) {
      const y0 = S * .5 + (r() - .5) * 40;
      x.fillStyle = 'rgba(235,215,140,.55)';
      for (let i = 0; i < S; i += 56) if (r() > .25) { x.save(); x.translate(i, y0); x.rotate((r() - .5) * .05); x.fillRect(0, -3, 32, 6); x.restore(); }
    }
    // трещины
    x.lineCap = 'round';
    for (let i = 0; i < (tiled ? 0 : 10); i++) {
      let px = r() * S, py = r() * S, a = r() * 6.28;
      x.strokeStyle = 'rgba(30,26,22,.75)'; x.lineWidth = 1 + r() * 2;
      x.beginPath(); x.moveTo(px, py);
      for (let j = 0; j < 8; j++) { a += (r() - .5) * 1.2; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); }
      x.stroke();
      // трава в трещине
      x.strokeStyle = r() < .5 ? '#6a7d34' : '#82963e'; x.lineWidth = 1.4;
      for (let k = 0; k < 6; k++) { const gx = px + (r() - .5) * 20, gy = py + (r() - .5) * 14; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (r() - .5) * 5, gy - 4 - r() * 6); x.stroke(); }
    }
    // пятна земли с травой
    for (let i = 0; i < (tiled ? 0 : 6); i++) {
      const px = r() * S, py = r() * S, rad = 20 + r() * 40;
      if (this.noise((wx + px) / 150 + 9, (wy + py) / 150) < .45) continue;
      x.fillStyle = 'rgba(110,92,64,.85)'; x.beginPath(); x.ellipse(px, py, rad, rad * .6, r() * 3, 0, 7); x.fill();
      x.strokeStyle = '#7a8f3a'; x.lineWidth = 1.5;
      for (let k = 0; k < 30; k++) { const gx = px + (r() - .5) * rad * 1.6, gy = py + (r() - .5) * rad; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (r() - .5) * 5, gy - 4 - r() * 7); x.stroke(); }
    }
    // лужи
    for (let i = 0; i < (this.map === 'port' || this.map === 'park' ? 0 : 2); i++) if (r() < .5) {
      const px = r() * S, py = r() * S, rad = 14 + r() * 26;
      x.fillStyle = 'rgba(58,66,72,.9)'; x.beginPath(); x.ellipse(px, py, rad, rad * .45, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(190,210,225,.3)'; x.beginPath(); x.ellipse(px - rad * .2, py - rad * .1, rad * .5, rad * .15, 0, 0, 7); x.fill();
    }
    // щебень
    for (let i = 0; i < (tiled ? 0 : 40); i++) { const v = 110 + (r() * 50 | 0); x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; const s = 1.5 + r() * 3.5; x.beginPath(); x.moveTo(r() * S, r() * S); const px = r() * S, py = r() * S; x.rect(px, py, s, s * .7); x.fill(); }

    ch = { c };
    this.chunks.set(key, ch);
    if (this.chunks.size > 40) this.chunks.delete(this.chunks.keys().next().value);
    return ch;
  },

  drawProp(x, p, sx, sy, t) {
    const OL = '#120e0b';
    x.save(); x.translate(sx, sy); x.lineJoin = 'round'; x.lineCap = 'round';
    const sh = (w, h) => { x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(0, 3, w, h, 0, 0, 7); x.fill(); };
    const box = (x0, y0, w, h, fill) => { x.fillStyle = fill; x.fillRect(x0, y0, w, h); x.strokeStyle = OL; x.lineWidth = 1.5; x.strokeRect(x0, y0, w, h); };
    if (p.type === 'barrel') {
      sh(15, 5);
      box(-10, -26, 20, 28, '#7a3a1c');
      x.fillStyle = '#9a5a2a'; x.fillRect(-9, -25, 6, 26);
      x.fillStyle = '#4a2410'; x.fillRect(-10, -18, 20, 2.5); x.fillRect(-10, -8, 20, 2.5);
      x.fillStyle = '#1b120c'; x.beginPath(); x.ellipse(0, -26, 10, 3.5, 0, 0, 7); x.fill();
      for (let i = 0; i < 5; i++) {
        const f = Math.sin(t * 10 + i * 1.7 + p.s * 9) * 3;
        x.fillStyle = i % 2 ? '#ffb347' : '#ff6a1f';
        x.beginPath(); x.moveTo(-8 + i * 4, -26); x.quadraticCurveTo(-8 + i * 4 + f, -38 - (i % 2) * 6, -5 + i * 3.5, -44 - f); x.quadraticCurveTo(-2 + i * 4, -32, -3 + i * 4, -26); x.fill();
      }
      x.fillStyle = '#fff1c0'; x.beginPath(); x.ellipse(0, -28, 5, 2.5, 0, 0, 7); x.fill();
    } else if (p.type === 'radbarrel') {
      sh(14, 5);
      box(-9, -24, 18, 26, '#c9a227');
      x.fillStyle = '#e3c04a'; x.fillRect(-8, -23, 5, 24);
      x.fillStyle = OL; x.beginPath(); x.arc(1, -12, 5, 0, 7); x.fill();
      x.fillStyle = '#c9a227'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(1, -12); x.arc(1, -12, 4.5, i * 2.09 + .3, i * 2.09 + 1.35); x.fill(); }
      const pulse = .6 + Math.sin(t * 2 + p.s * 6) * .3;
      x.fillStyle = `rgba(157,255,74,${pulse})`; x.beginPath(); x.ellipse(-3, 3, 14, 4, 0, 0, 7); x.fill();
    } else if (p.type === 'crystal') {
      sh(22, 7);
      const cr = [[-13, 0, 8, 30, -.35], [0, 2, 10, 44, 0], [12, 0, 7, 26, .4], [-5, 4, 6, 18, -.7]];
      for (const [a, b, w, h, rot] of cr) {
        x.save(); x.translate(a, b); x.rotate(rot);
        x.fillStyle = '#1f8a7a'; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w / 2, -h * .75); x.lineTo(0, -h); x.lineTo(w / 2, -h * .75); x.lineTo(w / 2, 0); x.closePath(); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.3; x.stroke();
        x.fillStyle = '#6fffe0'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -h); x.lineTo(w / 2, -h * .75); x.lineTo(w / 2, 0); x.fill();
        x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-1, -h * .8, 2, h * .45);
        x.restore();
      }
    } else if (p.type === 'wreck') {
      x.scale(p.s < .5 ? 1 : -1, 1);
      sh(46, 10);
      x.fillStyle = '#5a3a24'; x.strokeStyle = OL; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(-44, 0); x.lineTo(-44, -14); x.lineTo(-26, -16); x.lineTo(-16, -30); x.lineTo(16, -30); x.lineTo(28, -16); x.lineTo(44, -14); x.lineTo(44, 0); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#7a4a2a'; x.fillRect(-40, -13, 30, 4); x.fillRect(10, -13, 30, 4);
      x.fillStyle = '#1b1f22'; x.beginPath(); x.moveTo(-13, -27); x.lineTo(-2, -27); x.lineTo(-2, -17); x.lineTo(-21, -17); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(2, -27); x.lineTo(14, -27); x.lineTo(22, -17); x.lineTo(2, -17); x.closePath(); x.fill();
      x.fillStyle = 'rgba(160,190,210,.15)'; x.fillRect(4, -26, 5, 8);
      x.fillStyle = '#1a1714'; x.beginPath(); x.arc(-28, 0, 7, 0, 7); x.arc(28, 0, 7, 0, 7); x.fill();
      x.fillStyle = '#3a3530'; x.beginPath(); x.arc(-28, 0, 3, 0, 7); x.arc(28, 0, 3, 0, 7); x.fill();
      x.fillStyle = 'rgba(30,20,12,.5)'; x.fillRect(-30, -8, 8, 5); x.fillRect(20, -22, 6, 5);
      x.strokeStyle = '#56682f'; x.lineWidth = 1.4; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(-40 + i * 11, 1); x.lineTo(-41 + i * 11 + (i % 2) * 3, -8); x.stroke(); }
    } else if (p.type === 'lamp') {
      sh(8, 3);
      x.fillStyle = '#4a4d50'; x.fillRect(-2, -70, 4, 72); x.strokeStyle = OL; x.lineWidth = 1.2; x.strokeRect(-2, -70, 4, 72);
      x.fillRect(-2, -72, 20, 4); x.strokeRect(-2, -72, 20, 4);
      const on = Math.sin(t * 23 + p.s * 40) > -.6 || Math.sin(t * 3 + p.s) > 0;
      x.fillStyle = on ? '#fff6d0' : '#6a6a60'; x.fillRect(12, -68, 8, 3);
    } else if (p.type === 'tires') {
      sh(16, 5);
      for (const [a, b] of [[-7, -4], [7, -4], [0, -13]]) { x.fillStyle = '#1a1816'; x.beginPath(); x.ellipse(a, b, 9, 5, 0, 0, 7); x.fill(); x.strokeStyle = '#3a3632'; x.lineWidth = 1.2; x.stroke(); x.fillStyle = '#0c0b0a'; x.beginPath(); x.ellipse(a, b, 4, 2.2, 0, 0, 7); x.fill(); }
    } else if (p.type === 'block') {
      sh(20, 6);
      box(-18, -16, 36, 18, '#8a857a'); x.fillStyle = '#a39e92'; x.fillRect(-17, -15, 34, 4);
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-6, -10, 10, 6);
      x.strokeStyle = '#7a3a1c'; x.lineWidth = 2; x.beginPath(); x.moveTo(-10, -16); x.lineTo(-13, -30); x.moveTo(4, -16); x.lineTo(7, -28); x.lineTo(12, -30); x.stroke();
    } else if (p.type === 'mushroom') {
      x.fillStyle = '#d9d2c0'; x.fillRect(-1.5, -6, 3, 6);
      x.fillStyle = '#9dff4a'; x.beginPath(); x.ellipse(0, -7, 6, 3.5, 0, 3.14, 6.28); x.fill();
    }
    x.restore();
  },

  drawBelt(x, cx, cy, S) {
    if (((cy % 3) + 3) % 3 !== 1 || U.hash(cx, cy) % 5 === 0) return;
    const y0 = S * .5 - this.BELT_W / 2, w = this.BELT_W, dir = ((cy / 3) | 0) % 2 ? 1 : -1;
    x.fillStyle = '#1c1a17'; x.fillRect(0, y0 - 6, S, w + 12);
    x.fillStyle = '#3a3630'; x.fillRect(0, y0, S, w);
    for (let i = 0; i < S; i += 32) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i, y0, 3, w); }
    // жёлто-чёрные борта
    for (const yy of [y0 - 6, y0 + w]) for (let i = 0; i < S; i += 16) { x.fillStyle = (i / 16) % 2 ? '#e2b42a' : '#14110e'; x.fillRect(i, yy, 16, 6); }
    // шевроны по направлению
    x.strokeStyle = 'rgba(226,180,42,.55)'; x.lineWidth = 5;
    for (let i = 24; i < S; i += 64) { const cxp = i, cyp = y0 + w / 2; x.beginPath(); x.moveTo(cxp - 10 * dir, cyp - 16); x.lineTo(cxp + 10 * dir, cyp); x.lineTo(cxp - 10 * dir, cyp + 16); x.stroke(); }
  },
  propLight(p, t) {
    if (p.type === 'garland') return { r: 170, c: 'rgba(255,200,110,.45)', y: -70, dx: 14 };
    if (p.type === 'slamp') return { r: 220, c: 'rgba(255,200,120,.6)', y: -80 };
    if (p.type === 'cabinet') return { r: 70, c: 'rgba(120,255,120,.35)', y: -50 };
    if (p.type === 'pipe') return { r: 120, c: 'rgba(157,255,74,.45)', y: -8, dx: 16 };
    if (p.type === 'wbarrel') return { r: 110, c: 'rgba(157,255,74,.45)', y: -4, dx: 10 };
    if (p.type === 'logshroom') return { r: 100, c: 'rgba(120,255,110,.45)', y: -20 };
    if (p.type === 'barrel') return { r: 190, c: 'rgba(255,140,50,.55)', y: -48 };
    if (p.type === 'crystal') return { r: 160, c: 'rgba(90,255,220,.45)', y: -34 };
    if (p.type === 'radbarrel') return { r: 110, c: 'rgba(157,255,74,.4)', y: -6 };
    if (p.type === 'lamp') { const on = Math.sin(t * 23 + p.s * 40) > -.6 || Math.sin(t * 3 + p.s) > 0; return on ? { r: 170, c: 'rgba(255,240,200,.35)', y: -70, dx: 18 } : null; }
    if (p.type === 'mushroom') return { r: 50, c: 'rgba(157,255,74,.35)', y: -6 };
    return null;
  },

  // ---------- враги ----------
  drawEnemy(x, e, sx, sy, t) {
    const S = this.SIZE[e.type] * (e.scale || 1);
    const flip = e.vx < 0 ? -1 : 1;
    this.frame(x, e.type, (e.ph | 0) % 4, sx, sy + e.r * .55, S, flip, e.fl > 0, e.sq, 1 / e.sq);
  },

  // ---------- герой ----------
  drawHero(x, h, sx, sy, t) {
    const S = this.SIZE[h.id] || 64;
    x.save();
    if (h.inv > 0 && ((t * 24) | 0) % 2) x.globalAlpha = .45;
    const f = h.moving ? ((h.step / 1.6) | 0) % 4 : 0;
    this.frame(x, h.id, f, sx, sy + 9, S, h.face, false, h.sqx, h.sqy);
    x.restore();
  },
};
