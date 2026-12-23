// Эффекты: частицы, цифры урона, тряска, замирание кадра, декали на земле
const FX = {
  parts: [], nums: [], decals: [], rings: [], trauma: 0, stop: 0, flashT: 0, flashC: '#fff',

  reset() { this.parts = []; this.nums = []; this.decals = []; this.rings = []; this.trauma = 0; this.stop = 0; this.flashT = 0; },
  // тряска с потолком: много мелких взрывов подряд не раскачивают экран сильнее, чем один крупный
  shake(v) { this.trauma = Math.min(.7, this.trauma + v * Math.max(.25, 1 - this.trauma)); },
  hitstop(ms) { this.stop = Math.max(this.stop, ms / 1000); },
  flash(c, t = .15) { this.flashC = c; this.flashT = t; },

  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + U.rand(-(o.spread || .6), o.spread || .6) : Math.random() * 6.283;
      const sp = U.rand(o.min || 60, o.max || 220);
      this.parts.push({
        x, y, z: o.z || 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7, vz: U.rand(o.up0 || 40, o.up || 160),
        t: U.rand(.35, o.life || .7), life: o.life || .7, c: Array.isArray(o.c) ? U.pick(o.c) : (o.c || '#fff'),
        s: U.rand(o.s0 || 1.5, o.s || 3.5), glow: o.glow, grav: o.grav ?? 420, drag: o.drag ?? 2.2,
      });
    }
  },
  spark(x, y, c) { this.burst(x, y, 6, { c: [c, '#fff'], min: 120, max: 320, up: 60, life: .25, s: 2.5, glow: true, grav: 0, drag: 6 }); },
  soul(x, y, c) { this.parts.push({ x, y, z: 10, vx: U.rand(-10, 10), vy: 0, vz: 55, t: .9, life: .9, c, s: 4, glow: true, grav: -20, drag: 1, soul: 1 }); },

  num(x, y, v, crit) { this.nums.push({ x: x + U.rand(-6, 6), y, v: Math.round(v), t: .7, crit }); },
  tag(x, y, text, col) { this.nums.push({ x, y, v: text, t: 1, tag: true, col }); },
  decal(x, y, kind, r, life = 6) { this.decals.push({ x, y, kind, r, t: life, life, a: Math.random() * 6.283 }); if (this.decals.length > 120) this.decals.shift(); },
  ring(x, y, r0, r1, c, life = .4, w = 6) { this.rings.push({ x, y, r0, r1, c, t: life, life, w }); },

  update(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.flashT = Math.max(0, this.flashT - dt);
    for (const p of this.parts) {
      p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.grav * dt;
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d;
      if (p.z < 0 && !p.soul) { p.z = 0; p.vz *= -0.35; p.vx *= .6; p.vy *= .6; }
    }
    this.parts = this.parts.filter(p => p.t > 0);
    if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
    for (const n of this.nums) { n.t -= dt; n.y -= 34 * dt; }
    this.nums = this.nums.filter(n => n.t > 0);
    for (const d of this.decals) d.t -= dt;
    this.decals = this.decals.filter(d => d.t > 0);
    for (const r of this.rings) r.t -= dt;
    this.rings = this.rings.filter(r => r.t > 0);
  },

  offset() { const s = this.trauma * this.trauma * 18; return [U.rand(-s, s), U.rand(-s, s)]; },

  drawDecals(x, ox, oy) {
    for (const d of this.decals) {
      const a = Math.min(1, d.t / (d.life * .3)), sx = d.x - ox, sy = d.y - oy;
      x.save(); x.globalAlpha = a; x.translate(sx, sy);
      if (d.kind === 'crack') {
        x.strokeStyle = 'rgba(10,8,6,.85)'; x.lineWidth = 3;
        for (let i = 0; i < 9; i++) { const an = d.a + i * .698; x.beginPath(); x.moveTo(0, 0); let px = 0, py = 0; for (let j = 1; j < 5; j++) { px = Math.cos(an + Math.sin(j * 7 + i) * .3) * d.r * j / 4; py = Math.sin(an + Math.cos(j * 5 + i) * .3) * d.r * j / 4 * .7; x.lineTo(px, py); } x.stroke(); }
        x.strokeStyle = `rgba(255,170,80,${a * .5})`; x.lineWidth = 1; x.stroke();
      } else if (d.kind === 'blood') {
        x.fillStyle = 'rgba(60,30,20,.45)'; x.beginPath(); x.ellipse(0, 0, d.r, d.r * .55, d.a, 0, 7); x.fill();
      } else if (d.kind === 'mud') {
        x.fillStyle = 'rgba(90,150,40,.55)'; x.beginPath(); x.ellipse(0, 0, d.r, d.r * .6, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(190,255,120,.25)'; x.beginPath(); x.ellipse(-d.r * .2, -d.r * .1, d.r * .5, d.r * .25, 0, 0, 7); x.fill();
      } else if (d.kind === 'scorch') {
        x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(0, 0, d.r, d.r * .6, 0, 0, 7); x.fill();
      }
      x.restore();
    }
  },

  drawParts(x, ox, oy) {
    for (const p of this.parts) {
      const a = Math.min(1, p.t / (p.life * .5)), sx = p.x - ox, sy = p.y - oy - p.z;
      if (p.glow) {
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * .7;
        const g = ART.glow(p.c), r = p.s * 5; x.drawImage(g, sx - r, sy - r, r * 2, r * 2);
        x.globalCompositeOperation = 'source-over';
      }
      x.globalAlpha = a; x.fillStyle = p.c; x.fillRect(sx - p.s / 2, sy - p.s / 2, p.s, p.s);
    }
    x.globalAlpha = 1;
    for (const r of this.rings) {
      const k = 1 - r.t / r.life, rad = U.lerp(r.r0, r.r1, 1 - (1 - k) ** 3);
      x.globalAlpha = (1 - k) * .9; x.strokeStyle = r.c; x.lineWidth = r.w * (1 - k) + 1;
      x.beginPath(); x.ellipse(r.x - ox, r.y - oy, rad, rad * .72, 0, 0, 7); x.stroke();
    }
    x.globalAlpha = 1;
  },

  drawNums(x, ox, oy) {
    x.textAlign = 'center';
    for (const n of this.nums) {
      const k = 1 - n.t / .7, sc = k < .15 ? 1 + (0.15 - k) * 5 : 1;
      x.globalAlpha = Math.min(1, n.t * 4);
      x.font = n.tag ? '700 12px "PT Sans", sans-serif' : `700 ${Math.round((n.crit ? 20 : 14) * sc)}px "PT Sans", sans-serif`;
      x.lineWidth = 3; x.strokeStyle = '#000'; x.strokeText(n.v, n.x - ox, n.y - oy);
      x.fillStyle = n.tag ? n.col : n.crit ? '#ffd23a' : '#fff'; x.fillText(n.v, n.x - ox, n.y - oy);
    }
    x.globalAlpha = 1;
  },
};
