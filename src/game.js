// Основной цикл: герой, оружие, враги, спавн, свет, интерфейс
(() => {
const cv = document.getElementById('ov'), cx = cv.getContext('2d');
const $ = id => document.getElementById(id);
let W = 0, H = 0, DPR = 1;
let vign = null;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const [v, vx] = U.canvas(W, H);
  const g = vx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .6);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,14,8,.35)');
  vx.fillStyle = g; vx.fillRect(0, 0, W, H); vign = v;
}
addEventListener('resize', resize);

// ---------- ввод ----------
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Escape') togglePause(); });
addEventListener('keyup', e => keys[e.code] = false);
const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
cv.addEventListener('pointerdown', e => { joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY; });
addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
const jEnd = e => { if (e.pointerId === joy.id) joy.on = false; };
addEventListener('pointerup', jEnd); addEventListener('pointercancel', jEnd);

// ---------- состояние ----------
let DAILY = null, keep = null;   // забег дня и выбор игрока, который он временно подменяет
let S = 'menu', EP = [], hero, E, PR, GEMS, CHESTS, HAZ, TL, FLIES, W8, PS, boss, cam, ALLY, BOLTS, STRIKES, HAM = [];
const SD = SAVE.load();
const lateUnlock = d => { const w = (d.stats || {}).wins || {}; if (w.metro) d.unlock.port = true; if (w.port) d.unlock.night = true; if (w.night) d.unlock.park = true; return d; };
lateUnlock(SD);
I18N.init();
let sel = SD.hero, mapSel = SD.map, UNLOCK = SD.unlock;
if (!UNLOCK[mapSel]) mapSel = 'suburb';
const MAP = () => DATA.maps[mapSel];
if (!DATA.heroes[sel]) sel = 'bulldozer';
let DROPT = {}, curKind = null;
// чертежи: часть оружия закрыта, пока не найдёшь чертёж в ящике элиты или у босса
const WOPEN = k => !DATA.weapons[k].locked || (SAVE.data.wunl || {})[k];
function findBlueprint(force) {
  const left = Object.keys(DATA.weapons).filter(k => !WOPEN(k));
  if (!left.length || (!force && Math.random() > .25)) return null;
  const k = U.pick(left), wu = { ...(SAVE.data.wunl || {}), [k]: true };
  SAVE.commit({ wunl: wu });
  return k;
}
const WKIND = { nailer: 'pierce', drone: 'shock', hook: 'cut', cryo: 'cold', mace: 'blunt', runes: 'cut', sickle: 'cut', potion: 'acid', bow: 'pierce', revolver: 'pierce', staff: 'shock', bell: 'blunt', flamer: 'fire', mines: 'blast' };
const KNAME = { blunt: 'дробящее', cut: 'режущее', pierce: 'колющее', fire: 'огонь', acid: 'кислота', shock: 'ток', blast: 'взрыв', cold: 'холод' };
// чем бить на карте: средние уязвимости её мутантов
function mapHint(id) {
  const m = DATA.maps[id], list = [m.base, m.mid, m.late, m.pack, m.boss], acc = {};
  for (const t of list) for (const [k, v] of Object.entries(DATA.enemies[t].mods || {})) acc[k] = (acc[k] || 0) + (v - 1);
  const sorted = Object.entries(acc).sort((a, b) => b[1] - a[1]);
  const good = sorted.filter(x => x[1] > .3).slice(0, 2).map(x => KNAME[x[0]]), bad = sorted.filter(x => x[1] < -.3).slice(-1).map(x => KNAME[x[0]]);
  return (good.length ? 'боятся: ' + good.join(', ') : '') + (bad.length ? (good.length ? ' · ' : '') + 'плевать на: ' + bad.join(', ') : '');
}
let threat = 0, bossN = 0, bossNext = 0;
// сложность: выбранная, но не выше открытой на этой карте; забег дня всегда обычный
const openLv = id => Math.min(2, Math.max(((SAVE.data.stats || {}).hard || {})[id] || 0, ((SAVE.data.stats || {}).wins || {})[id] ? 1 : 0));
const pickedLv = () => DAILY ? 0 : Math.min(SAVE.data.diff || 0, openLv(mapSel));
// у забега сложность своя, с самого старта: победа открывает следующую, но этот забег ею не становится
let runLv = 0;
const curLv = () => runLv;
const LV = () => DATA.levels[curLv()];
const ramp = v => 1 + (v - 1) * Math.min(1, Math.max(0, (T - 60) / 120));
// рекорды на разных сложностях — разные зачёты
const mapKey = (id, lv) => lv ? id + '@' + lv : id;
const THR = () => T > DATA.threatFrom ? (T - DATA.threatFrom) / DATA.threatStep : 0;
let T, kills, gold, spawnT, packT, eliteT, bossSpawned, combo, comboT, pendingLv;
// ---------- мастерская ----------
let NUTS = SD.nuts, META = SD.meta;
const ML = id => META[id] || 0;
const saveMeta = () => SAVE.commit({ nuts: NUTS, meta: META });
let banked = 0;
function bank() { const d = gold - banked; if (d > 0) { NUTS += d; banked = gold; SAVE.commit({ nuts: NUTS, earned: (SAVE.data.earned || 0) + d }); } }
let best = SD.best || 0;

// надетый внешний вид
let TRAIL = null, KILLFX = null;
const COS = () => SAVE.data.cos || { own: {}, on: {} };
function applyStyle() {
  const on = COS().on || {}, get = slot => DATA.cosmetics.find(c => c.id === on[slot] && c.slot === slot) || null;
  ART.skin = get('skin_' + sel); TRAIL = get('trail'); KILLFX = get('kill');
}
function refundOld() {
  const price = { gold: 8000, frost: 3000, toxic: 3000, blood: 3000 }, own = { ...COS().own }, on = { ...COS().on }, ref = { ...(COS().ref || {}) };
  let back = 0;
  for (const id in price) if (own[id] && !ref[id]) { back += price[id]; ref[id] = 1; delete own[id]; }
  if (!back) return;
  delete on.skin; NUTS += back;
  SAVE.commit({ nuts: NUTS, cos: { own, on, ref }, spent: Math.max(0, (SAVE.data.spent || 0) - back) });
}
const rank = id => (SAVE.data.mastery || {})[id] || 0;
const mastered = n => hero.m >= n;

function reset() {
  applyStyle();
  const d = DATA.heroes[sel];
  hero = { id: sel, x: 0, y: 0, vx: 0, vy: 0, r: DATA.heroR, hp: d.hp, max: d.hp, spd: d.spd, armor: 0, mag: 75, dmg: 1, area: 1, cd: 1, regen: 0,
    face: 1, step: 0, moving: false, inv: 0, sqx: 1, sqy: 1, lvl: 1, xp: 0, next: DATA.xpNext(1), crit: .1, thorns: 0, knock: 1, leech: 0, dur: 1, ultT: 8, ultCd: d.ultCd, ult: d.ult, gift: d.gift, swinging: false };
  hero.m = rank(sel); hero.quake = 0; if (sel === 'tesla' && hero.m >= 3) hero.ultCd *= .7;
  BUFFS = {}; readyNotified.clear(); HAM = []; banked = 0; EP = []; ART.setMap(mapSel); hero.wt = 0;
  hero.max += ML('hp') * 8; hero.hp = hero.max; hero.dmg += ML('dmg') * .05; hero.spd *= 1 + ML('spd') * .03; hero.mag *= 1 + ML('mag') * .12;
  hero.luck = 1 + ML('luck') * .25; hero.xpm = 1 + ML('xp') * .05; hero.rerolls = ML('reroll'); hero.revives = ML('revive');
  E = []; PR = []; GEMS = []; CHESTS = []; HAZ = []; TL = []; FLIES = []; ALLY = []; BOLTS = []; STRIKES = [];
  const w0 = d.weapon;
  W8 = { [w0]: { lvl: 1, t: .4, sw: 0, evo: false } };
  if (sel === 'baryga') W8[U.pick(Object.keys(DATA.weapons).filter(k => k !== w0 && WOPEN(k)))] = { lvl: 1, t: 1, sw: 0, evo: false }; PS = {}; POOL = makePool(Object.keys(W8)); hero.mainW = w0; hero.atk = 0; hero.dir = 'side';
  boss = null; cam = { x: 0, y: 0 };
  resetIce(); resetGens(); resetRides();
  feat = { hitT: 0, healed: false, froze: false, supply: 0 };
  SUPPLY = null; supplyT = 40; T = 0; kills = 0; gold = 0; spawnT = 0; packT = 25; eliteT = 75; bossSpawned = false; DROPT = {}; TRAIN = null; trainT = 10; alarm = 0; alarmT = 60; pressT = 5; barrelT = 1; threat = 0; bossN = 0; bossNext = 0; combo = 0; comboT = 0; pendingLv = 0;
  if (DAILY) {
    const r = DAILY.rule.id;
    if (r === 'glass') { hero.dmg += .6; hero.max = hero.hp = Math.round(hero.max / 2); }
    if (r === 'frenzy') hero.xpm *= 1.5;
    if (r === 'elite') eliteT = 20;
    if (r === 'noheal') hero.cd *= .8;
  }
  FX.reset();
}
const rule = id => DAILY && DAILY.rule.id === id;
// набор забега: несколько пар «оружие + предмет», карточки выпадают только из них, поэтому пару собрать реально.
// В забеге дня порядок зависит от даты, а не от случая
let POOL = { w: [], p: [] };
function makePool(start) {
  const seed = k => { let n = 2166136261; for (const ch of DAILY.date + k) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0; return n; };
  const rest = Object.keys(DATA.weapons).filter(k => !start.includes(k) && WOPEN(k)).map(k => [DAILY ? seed(k) : Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const w = [...start], lone = k => DATA.single.includes(k);
  for (const k of rest) if (w.length < DATA.pool && w.filter(q => lone(q) === lone(k)).length < DATA.pool / 2) w.push(k);
  for (const k of rest) if (w.length < DATA.pool && !w.includes(k)) w.push(k);   // открытых одного вида может не хватить
  return { w, p: w.map(k => DATA.evolutions[k].needs) };
}

// ---------- сетка для быстрых запросов ----------
const CELL = 64, grid = new Map();
const gkey = (x, y) => ((x + 4096) << 13) | (y + 4096);
function buildGrid() {
  grid.clear();
  for (const e of E) { const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); }
}
function query(x, y, r, fn) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const a = grid.get(gkey(i, j)); if (a) for (const e of a) if (!e.dead) fn(e); }
}
// цель только среди видимых на экране: герой не стреляет по тем, кого игрок ещё не видит
const onScreen = e => Math.abs(e.x - cam.x) < W / 2 - 6 + e.r && Math.abs(e.y - cam.y) < H / 2 - 6 + e.r;
function nearest(x, y, maxR = 520) {
  let b = null, bd = maxR * maxR;
  for (const e of E) { if (e.dead || e.rise > 0 || e.type === 'xbarrel' || !onScreen(e)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; b = e; } }
  return b;
}

// ---------- враги ----------
function spawnEnemy(type, opt = {}) {
  const d = DATA.enemies[type], th = THR(), s = (1 + T / 75) * (1 + th * DATA.threatHp) * (MAP().hpMul || 1) * ramp(LV().hp);
  let x = opt.x, y = opt.y;
  let rise = 0;
  if (x === undefined && d.emerge && !opt.elite && Math.random() < .5) { const a = Math.random() * 6.283, R0 = U.rand(150, 260); x = hero.x + Math.cos(a) * R0; y = hero.y + Math.sin(a) * R0; rise = .9; FX.burst(x, y, 12, { c: ['#5a7a3a', '#9dff4a', '#3a4a2a'], max: 140, up: 160, s: 3, life: .6 }); }
  if (x === undefined) { const a = opt.a ?? Math.random() * 6.283, R = Math.hypot(W, H) / 2 + 60 + Math.random() * 60; x = hero.x + Math.cos(a) * R; y = hero.y + Math.sin(a) * R; }
  const e = { type, x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: d.r, hp: d.hp * s, mh: d.hp * s, spd: d.spd * (1 + T / 900) * U.rand(.92, 1.08) * (rule('frenzy') ? 1.25 : 1), dmg: d.dmg,
    xp: d.xp * (1 + th * .1) * (MAP().xpMul || 1), col: d.col, ph: Math.random() * 4, fl: 0, sq: 1, scale: 1, stun: 0, rc: 0, sc: 0, bc: 0, dead: false };
  e.dmg *= (1 + th * DATA.threatDmg) * (MAP().dmgMul || 1) * ramp(LV().dmg);
  const bhp = d.hp * (1 + bossN * .8) * (MAP().bossHp || 1) * LV().boss;
  if (d.boss) Object.assign(e, { hp: bhp, mh: bhp, dmg: e.dmg, boss: true, beamT: 3, phase: 1, summonT: 6, beam: null });
  if (opt.elite) {
    const pk = U.pick(DATA.elitePerks);
    Object.assign(e, { elite: pk, scale: 1.7, r: e.r * 1.7, hp: e.hp * 12, mh: e.hp * 12, xp: e.xp * 8, dmg: e.dmg * 1.5 });
    if (pk.id === 'fast') e.spd *= 1.5;
    if (pk.id === 'tough') { e.hp *= 1.6; e.mh = e.hp; }
  }
  e.rise = rise; if (d.ranged) e.spitT = U.rand(1, 2.5);
  E.push(e); return e;
}

function damage(e, amount, kx = 0, ky = 0, o = {}) {
  if (e.dead) return;
  let crit = Math.random() < hero.crit;
  const first = hero.gift === 'instinct' && !e.touched;
  if (first) crit = true;
  e.touched = true;
  const ar = DATA.enemies[e.type].armor || 0, km = curKind ? (DATA.enemies[e.type].mods || {})[curKind] || 1 : 1;
  amount *= km;
  const d = Math.max(1, amount * (crit ? (first && mastered(3) ? 3 : 2) : 1) * (e.vuln > T ? e.vk || 1.15 : 1) - ar);
  if (ar && amount - ar < amount * .6 && Math.random() < .3) FX.burst(e.x, e.y - e.r, 3, { c: ['#fff3b0', '#c8c0b0'], max: 160, up: 60, s: 2, glow: true, life: .2 });
  e.hp -= d; e.fl = .09; e.sq = 1.25;
  if (!e.boss) { const kb = e.elite ? .3 : 1; e.kx += kx * kb * hero.knock; e.ky += ky * kb * hero.knock; }
  if (o.stun && !e.boss) { e.stun = Math.max(e.stun, o.stun * hero.dur); e.ice = !!o.ice; }
  if (km !== 1) { FX.num(e.x, e.y - e.r * 2, d, km > 1); if ((e.mt || 0) < T) { e.mt = T + 1.2; FX.tag(e.x, e.y - e.r * 2.8, I18N.tr(km > 1 ? 'уязвим' : km < .4 ? 'иммунитет' : 'стойкий'), km > 1 ? '#ffd23a' : '#a8b0b8'); } }
  else FX.num(e.x, e.y - e.r * 2, d, crit);
  FX.spark(e.x, e.y - e.r, e.col);
  SFX.hit();
  if (e.hp <= 0) kill(e);
}

function kill(e) {
  e.dead = true;
  if (DATA.enemies[e.type].barrel) {
    const was = kills; boomAt(e.x, e.y - 10, 110, 60 * hero.dmg + T / 4, 16);
    if (kills - was >= 10) achieve('blast');
    return;
  }
  if (DATA.enemies[e.type].bomber && !e.blown) boomAt(e.x, e.y, 70, 30, 0);
  kills++;
  if (hero.leech && hero.hp < hero.max && Math.random() < hero.leech) hero.hp = Math.min(hero.max, hero.hp + 2);
  FX.burst(e.x, e.y - 6, e.boss ? 80 : e.elite ? 30 : 9, { c: [e.col, '#2a2a2a', '#555'], max: e.boss ? 420 : 240, s: 4 });
  FX.soul(e.x, e.y - 10, e.col);
  FX.decal(e.x, e.y, 'blood', e.r * 1.1, 8);
  SFX.kill();
  if (KILLFX && FX.parts.length < 600) FX.burst(e.x, e.y - 14, 12, { c: KILLFX.cols, max: 220, up: 220, s0: 3.5, s: 6.5, life: .9, glow: Math.random() < .15 });
  if (e.charm > 0 && hero.id === 'baryga' && mastered(2) && Math.random() < .25) dropItem(e.x, e.y, 'gold');
  if (DATA.enemies[e.type].mud) { HAZ.push({ x: e.x, y: e.y, r: 46, t: 7, mud: true }); FX.decal(e.x, e.y, 'mud', 46, 7); }
  dropGem(e.x, e.y, e.xp);
  if (Math.random() < .03) dropItem(e.x, e.y, 'gold');
  for (const k in DATA.pickups) if (!(k === 'heal' && rule('noheal')) && T >= (DROPT[k] || 0) && Math.random() < DATA.pickups[k].chance * hero.luck) { DROPT[k] = T + DATA.pickups[k].cd; dropItem(e.x, e.y, k); break; }
  if (e.elite) {
    FX.hitstop(90); FX.shake(.4); CHESTS.push({ x: e.x, y: e.y, t: 0 }); RND.shock(...scr(e.x, e.y), 14);
    for (let i = 0; i < 5; i++) dropItem(e.x + U.rand(-20, 20), e.y + U.rand(-20, 20), 'gold');
    dropItem(e.x, e.y, U.pick(Object.keys(DATA.pickups).filter(k => !(k === 'heal' && rule('noheal')))));
  }
  if (e.boss) {
    boss = null; FX.hitstop(260); FX.shake(1); FX.flash('#fff4c4', .4); SFX.slam(); RND.shock(...scr(e.x, e.y), 34);
    CHESTS.push({ x: e.x, y: e.y, t: 0 });
    for (let i = 0; i < 25; i++) dropItem(e.x + U.rand(-60, 60), e.y + U.rand(-60, 60), 'gold');
    $('bossbar').classList.remove('on');
    bossNext = T + DATA.bossRepeat; recordBoss();
    if (hero.hp > 0 && hero.hp < hero.max * .1) achieve('edge');
    if (!feat.healed && !rule('noheal')) achieve('nomeds');
    { const bp = findBlueprint(true); if (bp) setTimeout(() => banner('Чертёж: ' + DATA.weapons[bp].name), 900); }
    if (!bossN) winT = 1.4;
  }
}

// взрыв: бьёт мутантов (dmgE) и героя (dmgH), если тот рядом
function boomAt(x, y, R, dmgE, dmgH) {
  query(x, y, R + 30, e => { if (e.dead) return; const dx = e.x - x, dy = e.y - y, l = Math.hypot(dx, dy) || 1; if (l < R + e.r) damage(e, dmgE, dx / l * 300, dy / l * 300); });
  if (dmgH && Math.hypot(hero.x - x, hero.y - y) < R * .85 + hero.r) hurtHero(dmgH);
  FX.burst(x, y, 34, { c: ['#fff3b0', '#ffb347', '#ff5a1a', '#3a302a'], max: 340, up: 260, s: 5, glow: true });
  FX.ring(x, y, 10, R, '#ffb347', .4, 10); FX.decal(x, y, 'crack', R * .5, 4); FX.shake(.06); SFX.burst(.3, .3, 300, .7);
  TL.push({ x, y, r: R * 2.2, c: 'rgba(255,160,60,.9)', t: .3, life: .3 });
}

function dropGem(x, y, v) {
  GEMS.push({ x, y, z: 6, vz: U.rand(80, 140), vx: U.rand(-40, 40), vy: U.rand(-30, 30), v, kind: 'xp', pull: false });
  if (GEMS.length > 420) { const g = GEMS.shift(); if (g.kind === 'xp') gainXp(g.v); }
}
function dropItem(x, y, kind) { GEMS.push({ x, y, z: 6, vz: U.rand(120, 180), vx: U.rand(-60, 60), vy: U.rand(-40, 40), v: 1, kind, pull: false, born: T }); }

// ---------- анимация атаки героя ----------
function atkAnim(k, tx) {
  const h = hero;
  if (k !== h.mainW) return;
  if (h.atk > .15) return;
  h.atkDur = k === 'revolver' ? .22 : .42; h.atk = h.atkDur; if (tx !== undefined && Math.abs(tx - h.x) > 4) h.atkFace = Math.sign(tx - h.x); else h.atkFace = h.face;
}
// ---------- оружие ----------
const EV = k => W8[k] && W8[k].evo;
// множитель урона из DATA.tune; lvl и evo можно передать, если удар помнит, каким оружие было в момент броска
function TUNE(k, lvl = W8[k]?.lvl || 1, evo = EV(k)) {
  const [a, b, c, e] = DATA.tune[k];
  return evo ? e : lvl <= 4 ? a + (b - a) * (lvl - 1) / 3 : b + (c - b) * (Math.min(lvl, 8) - 4) / 4;
}

function weaponUpdate(dt) {
  const h = hero;
  curKind = 'blunt'; const m = W8.mace;
  if (m) {
    m.t -= dt;
    if (m.sw > 0) { m.sw -= dt; h.swinging = m.sw > 0; }
    if (m.t <= 0 && !(m.wind > 0)) {
      const mR = (62 + m.lvl * 5) * h.area * (m.evo ? 1.25 : 1), tg = nearest(h.x, h.y, mR * 1.4);
      if (!tg) { m.t = .15; } else {
      m.t = Math.max(.55, 1.45 - m.lvl * .09) * h.cd;
      m.dirX = tg ? Math.sign(tg.x - h.x) || h.face : h.face;
      if (h.mainW === 'mace') { m.wind = .23; atkAnim('mace', h.x + m.dirX * 50); }
      else { const dx = tg.x - h.x, dy = tg.y - h.y, l = Math.hypot(dx, dy) || 1, k = Math.min(l, mR * .55) / l; HAM.push({ x: h.x + dx * k, y: h.y + dy * k, t: 0, face: m.dirX, lvl: m.lvl, evo: m.evo }); }
      SFX.swing();
    } }
    if (m.wind > 0 && (m.wind -= dt) <= 0) {
      m.sw = .3; h.swinging = true;
      const R = (62 + m.lvl * 5) * h.area * (m.evo ? 1.25 : 1), dmg = (12 + m.lvl * 4) * h.dmg * (m.evo ? 1.5 : 1) * TUNE('mace');
      let hits = 0;
      // центр удара — перед героем в сторону замаха; рядом с героем бьёт всегда
      const cxh = h.x + m.dirX * R * .55, cyh = h.y;
      query(cxh, cyh, R + 30, e => {
        const dx = e.x - cxh, dy = e.y - cyh, l = Math.hypot(dx, dy) || 1, near = Math.hypot(e.x - h.x, e.y - h.y) < 34 + e.r;
        if (l < R * .85 + e.r || near) { hits++; const kx = e.x - h.x, ky = e.y - h.y, kl = Math.hypot(kx, ky) || 1; damage(e, dmg, kx / kl * 160, ky / kl * 160, m.evo ? { stun: .8 } : {}); }
      });
      if (m.evo) {
        FX.ring(h.x, h.y, R * .6, R * 2.4, '#ffcf6a', .45, 10); RND.shock(...scr(h.x, h.y), 12);
        FX.decal(h.x, h.y, 'crack', R * .9, 2.5);
        setTimeout(() => { if (S !== 'play' && S !== 'up') return; query(h.x, h.y, R * 2.4, e => { const dx = e.x - h.x, dy = e.y - h.y, l = Math.hypot(dx, dy) || 1; if (l > R && l < R * 2.4) damage(e, dmg * .6, dx / l * 220, dy / l * 220, { stun: .8 }); }); }, 120);
        FX.shake(.12);
      }
      if (hits >= 6) { FX.hitstop(28); FX.shake(.12); }
      // пыль и трещина от удара о землю
      const fx = h.x + m.dirX * 34, fy = h.y + 6;
      FX.burst(fx, fy, 16, { c: ['#8a7a62', '#6b5d4a', '#a89a82'], min: 60, max: 220, up: 140, s: 4, life: .6 });
      FX.ring(cxh, cyh, 10, R * .85, 'rgba(230,215,180,.6)', .35, 6);
      FX.decal(fx, fy, 'crack', 26, 2.5); FX.shake(.08); SFX.burst(.18, .3, 180, .8);
      m.R = R;
    }
  }
  curKind = 'cut'; const ru = W8.runes;
  if (ru) {
    ru.a = (ru.a || 0) + dt * (2.5 + ru.lvl * .18);
    const n = 1 + Math.floor((ru.lvl + 1) / 2) + (EV('runes') ? 2 : 0), R = (70 + ru.lvl * 4) * h.area * (EV('runes') ? 1.3 : 1), dmg = (6 + ru.lvl * 2.5) * h.dmg * (EV('runes') ? 1.6 : 1) * TUNE('runes');
    ru.pts = [];
    for (let i = 0; i < n; i++) {
      const a = ru.a + i * 6.283 / n, px = h.x + Math.cos(a) * R, py = h.y + Math.sin(a) * R * .75;
      ru.pts.push([px, py, a]);
      query(px, py, 30, e => { if (e.rc > T) return; if ((e.x - px) ** 2 + (e.y - py) ** 2 < (e.r + 15) ** 2) { e.rc = T + .4; const l = Math.hypot(e.x - h.x, e.y - h.y) || 1; damage(e, dmg, (e.x - h.x) / l * 90, (e.y - h.y) / l * 90); } });
    }
  }
  curKind = 'cut'; const sk = W8.sickle;
  if (sk) {
    sk.t -= dt;
    if (sk.t <= 0 && !nearest(h.x, h.y)) sk.t = .2;
    else if (sk.t <= 0) {
      sk.t = Math.max(.8, 2.2 - sk.lvl * .12) * h.cd;
      const tg = nearest(h.x, h.y), n = 1 + Math.floor(sk.lvl / 3) + (EV('sickle') ? 2 : 0);
      const base = tg ? Math.atan2(tg.y - h.y, tg.x - h.x) : Math.random() * 6.283;
      atkAnim('sickle', tg ? tg.x : undefined);
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * .5;
        PR.push({ k: 'sickle', x: h.x, y: h.y - 10, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, out: (230 + sk.lvl * 8) * h.area, trav: 0, back: false, rot: 0, dmg: (10 + sk.lvl * 4) * h.dmg * (EV('sickle') ? 1.5 : 1) * TUNE('sickle'), t: 4, evo: EV('sickle') });
      }
    }
  }
  curKind = 'acid'; const po = W8.potion;
  if (po) {
    po.t -= dt;
    if (po.t <= 0) {
      const vis = E.filter(e => !e.dead && onScreen(e) && U.dist2(e, h) < 340 * 340);
      if (!vis.length) po.t = .2; else {
      po.t = Math.max(1.1, 2.6 - po.lvl * .15) * h.cd;
      const n = 1 + Math.floor(po.lvl / 3) + (EV('potion') ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const tg = vis[(Math.random() * vis.length) | 0];
        let tx = h.x + U.rand(-160, 160), ty = h.y + U.rand(-140, 140);
        if (tg && U.dist2(tg, h) < 320 * 320) { tx = tg.x; ty = tg.y; }
        atkAnim('potion', tx);
        PR.push({ k: 'flask', x0: h.x, y0: h.y - 20, x: h.x, y: h.y, tx, ty, t: .55, dur: .55, lvl: po.lvl, rot: 0 });
      }
    } }
  }
  curKind = 'pierce'; const bw = W8.bow;
  if (bw) {
    bw.t -= dt;
    if (bw.t <= 0) {
      bw.t = Math.max(.35, .95 - bw.lvl * .06) * h.cd * (EV('bow') ? .5 : 1);
      const tg = nearest(h.x, h.y, 600), n = 1 + Math.floor(bw.lvl / 3) + (EV('bow') ? 2 : 0);
      const base = tg ? Math.atan2(tg.y - h.y, tg.x - h.x) : (h.face > 0 ? 0 : Math.PI);
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .14; PR.push({ k: 'arrow', x: h.x, y: h.y - 14, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, a, t: 1.1, dmg: (9 + bw.lvl * 3) * h.dmg * TUNE('bow'), p: EV('bow') ? 99 : 3 + Math.floor(bw.lvl / 2), hit: new Set(), evo: EV('bow') }); }
      if (tg) { SFX.swing(); atkAnim('bow', tg.x); }
    }
  }
  curKind = 'pierce'; const rv = W8.revolver;
  if (rv) {
    rv.t -= dt;
    if (rv.t <= 0) {
      const tg = nearest(h.x, h.y, 560);
      if (tg) {
        rv.t = Math.max(.34, .85 - rv.lvl * .055) * h.cd;
        const ev = rv.evo, tgs = [tg];
        if (ev) { const ex = E.filter(e => !e.dead && e !== tg && onScreen(e) && U.dist2(e, h) < 560 * 560).sort((a, b) => U.dist2(a, h) - U.dist2(b, h)); tgs.push(...ex.slice(0, 2)); }
        for (const t2 of tgs) {
          const a = Math.atan2(t2.y - (h.y - 22), t2.x - h.x);
          PR.push({ k: 'arrow', bullet: true, x: h.x + Math.cos(a) * 24, y: h.y - 22, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, a, t: .8, dmg: (11 + rv.lvl * 4) * h.dmg * (ev ? 1.5 : 1) * TUNE('revolver'), p: 3 + Math.floor(rv.lvl / 2), hit: new Set(), evo: ev, rico: ev ? 2 : 0 });
          FX.burst(h.x + Math.cos(a) * 30, h.y - 22 + Math.sin(a) * 30, ev ? 9 : 5, { c: ev ? ['#fff3b0', '#ffd23a', '#ff9a3a'] : ['#fff3b0', '#ffb347'], min: 80, max: ev ? 260 : 200, up: 20, s: ev ? 3 : 2.5, life: .2, glow: true, grav: 0, dir: a, spread: .4 });
        }
        atkAnim('revolver', tg.x); SFX.burst(.08, .25, 2600, 1.5); SFX.tone(ev ? 180 : 140, .08, 'square', .08, .4);
      } else rv.t = .2;
    }
  }
  curKind = 'shock'; const stf = W8.staff;
  if (stf) {
    stf.t -= dt;
    if (stf.t <= 0) {
      stf.t = Math.max(.7, 2 - stf.lvl * .12) * h.cd;
      let cur = nearest(h.x, h.y, 420); if (cur) atkAnim('staff', cur.x); const seen = new Set(), pts = [[h.x + 26 * (hero.atkFace || h.face), h.y - 34]];
      for (let j = 0; j < (4 + stf.lvl) * (EV('staff') ? 2 : 1) && cur; j++) {
        seen.add(cur); pts.push([cur.x, cur.y - cur.r]); damage(cur, (14 + stf.lvl * 4) * h.dmg * (EV('staff') ? 1.6 : 1) * TUNE('staff'));
        let nx = null, bd = 190 * 190; for (const e of E) { if (e.dead || seen.has(e)) continue; const d2 = U.dist2(e, cur); if (d2 < bd) { bd = d2; nx = e; } }
        cur = nx;
      }
      if (pts.length > 1) { BOLTS.push({ pts, t: .2, evo: EV('staff') }); if (EV('staff')) for (const q of pts) FX.burst(q[0], q[1], 4, { c: ['#d8a8ff', '#fff3b0', '#9fd8ff'], max: 160, up: 80, s: 3, glow: true, life: .35 }); SFX.tone(1200, .12, 'sawtooth', .05, .3); }
    }
  }
  curKind = 'blunt'; const be = W8.bell;
  if (be) {
    be.t -= dt;
    if (be.t <= 0) {
      be.t = Math.max(2, 4.6 - be.lvl * .25) * h.cd;
      const R = (140 + be.lvl * 14) * h.area;
      FX.ring(h.x, h.y, 20, R, EV('bell') ? '#ffd23a' : '#bfe6ff', .45, EV('bell') ? 12 : 8); SFX.bell();
      if (EV('bell')) { FX.ring(h.x, h.y, 10, R * .7, '#fff3b0', .4, 6); RND.shock(...scr(h.x, h.y), 10); }
      PR.push({ k: 'bell', x: h.x, y: h.y, r: 20, R, t: .45, dmg: (8 + be.lvl * 4) * h.dmg * (EV('bell') ? 2 : 1) * TUNE('bell'), hit: new Set() });
      if (EV('bell')) h.hp = Math.min(h.max, h.hp + 5);
    }
  }
  curKind = 'fire'; const fl = W8.flamer;
  if (fl) {
    fl.t -= dt;
    const ev = EV('flamer'), len = (110 + fl.lvl * 12) * h.area * (ev ? 2 : 1), tg = nearest(h.x, h.y, len + 20);
    if (tg) {
      const a = Math.atan2(tg.y - h.y, tg.x - h.x); fl.a = fl.a === undefined ? a : fl.a + Math.atan2(Math.sin(a - fl.a), Math.cos(a - fl.a)) * Math.min(1, dt * 10);
      FX.burst(h.x + Math.cos(fl.a) * 22, h.y - 16 + Math.sin(fl.a) * 22, Math.ceil(dt * 140), { c: ev ? ['#fff3b0', '#ffd23a', '#ff9a1a'] : ['#fff3b0', '#ffb347', '#ff5a1a', '#c4301a'], min: len * 1.7, max: len * 2.5, up: 15, s: 7, life: .42, glow: true, grav: -40, dir: fl.a, spread: .3 });
      if (fl.t <= 0) {
        fl.t = .22 * h.cd;
        const dmg = (2.5 + fl.lvl * 1.2) * h.dmg * (ev ? 1.4 : 1) * TUNE('flamer');
        query(h.x, h.y, len, e => { const dx = e.x - h.x, dy = e.y - h.y, l = Math.hypot(dx, dy); if (l > len + e.r) return; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - fl.a), Math.cos(Math.atan2(dy, dx) - fl.a))); if (da < .42) { damage(e, dmg, dx / (l || 1) * 30, dy / (l || 1) * 30); e.burn = Math.max(e.burn || 0, T + 2 * h.dur); } });
        if (ev && Math.random() < .5) { const d0 = U.rand(.4, 1) * len; HAZ.push({ x: h.x + Math.cos(fl.a) * d0, y: h.y + Math.sin(fl.a) * d0, r: 26, t: 2.2 * h.dur, fire: true, mine: true, dps: (6 + fl.lvl * 2) * h.dmg * TUNE('flamer'), tick: 0 }); }
      }
    }
  }
  curKind = 'blast'; const mn = W8.mines;
  if (mn) {
    mn.t -= dt;
    if (mn.t <= 0) {
      mn.t = Math.max(1.1, 2.6 - mn.lvl * .14) * h.cd;
      const n = 1 + Math.floor(mn.lvl / 4) + (EV('mines') ? 3 : 0);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r0 = i ? U.rand(30, 90) : 0; if (PR.filter(q => q.k === 'mine').length >= 14) break; PR.push({ k: 'mine', x: h.x + Math.cos(a) * r0, y: h.y + 8 + Math.sin(a) * r0, t: 9, arm: .5, lvl: mn.lvl, evo: EV('mines') }); }
      SFX.tone(220, .05, 'square', .05);
    }
  }
  curKind = 'pierce'; const na = W8.nailer;
  if (na) {
    na.t -= dt;
    if (na.t <= 0) {
      const tg = nearest(h.x, h.y, 360);
      if (!tg) na.t = .2; else {
        na.t = Math.max(.45, 1.15 - na.lvl * .07) * h.cd;
        const ev = na.evo, n = ev ? 16 : 3 + Math.floor(na.lvl / 2), a0 = h.moving ? Math.atan2(h.vy, h.vx) : Math.atan2(tg.y - h.y, tg.x - h.x);
        for (let j = 0; j < n; j++) {
          const a = ev ? a0 + j * 6.283 / n : a0 + (j - (n - 1) / 2) * .12;
          PR.push({ k: 'arrow', nail: true, x: h.x, y: h.y - 16, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, a, t: .6, dmg: (9 + na.lvl * 2.8) * h.dmg * (ev ? 1.3 : 1) * TUNE('nailer'), p: 2 + (na.lvl >= 5 ? 1 : 0) + (ev ? 3 : 0), hit: new Set(), evo: ev });
        }
        atkAnim('nailer', h.x + Math.cos(a0) * 60); SFX.burst(.06, .2, 3200, 1.5);
      }
    }
  }
  curKind = 'shock'; const dr = W8.drone;
  if (dr) {
    const ev = dr.evo, n = ev ? 3 : 1;
    dr.a = (dr.a || 0) + dt * 1.6; dr.pts = [];
    for (let j = 0; j < n; j++) { const a = dr.a + j * 6.283 / n; dr.pts.push([h.x + Math.cos(a) * 52, h.y - 56 + Math.sin(a) * 18]); }
    dr.t -= dt;
    if (dr.t <= 0) {
      let shot = false;
      const taken = new Set();   // дроны эскадрильи бьют по разным целям
      for (const [px, py] of dr.pts) {
        let tg = null, bd = 380 * 380;
        for (const e of E) { if (e.dead || taken.has(e) || !onScreen(e)) continue; const d2 = (e.x - px) ** 2 + (e.y - py - 40) ** 2; if (d2 < bd) { bd = d2; tg = e; } }
        if (!tg) continue;
        taken.add(tg); shot = true; PR.push({ k: 'tracer', x: px, y: py, x2: tg.x, y2: tg.y - tg.r, t: .09, evo: ev });
        const hit = (18 + dr.lvl * 7) * h.dmg * (ev ? 1.2 : 1) * TUNE('drone'), tx = tg.x, ty = tg.y;
        damage(tg, hit);
        let more = 3; query(tx, ty, 80, e => { if (more > 0 && e !== tg && Math.hypot(e.x - tx, e.y - ty) < 46 + e.r) { more--; damage(e, hit * .7); } });   // пуля разрывная: задевает до трёх соседей
        FX.burst(tx, ty - 10, 5, { c: ev ? ['#ffd23a', '#fff3b0'] : ['#9fe8ff', '#eaffff'], min: 40, max: 130, s: 3, life: .25, glow: true });
      }
      dr.t = shot ? Math.max(.3, .8 - dr.lvl * .06) * h.cd : .2;
      if (shot) SFX.tone(900, .05, 'square', .03, .5);
    }
  }
  curKind = 'cut'; const ho = W8.hook;
  if (ho) {
    ho.t -= dt;
    if (ho.t <= 0) {
      const len = (170 + ho.lvl * 12) * h.area, ev = ho.evo;
      const vis = E.filter(e => !e.dead && onScreen(e) && U.dist2(e, h) < len * len).sort((a, b) => U.dist2(b, h) - U.dist2(a, h));
      if (!vis.length) ho.t = .2; else {
        ho.t = Math.max(1, 2.2 - ho.lvl * .13) * h.cd;
        const angles = [];
        for (const tg of vis) {
          const a = Math.atan2(tg.y - h.y, tg.x - h.x);
          if (angles.some(q => Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) < .8)) continue;
          angles.push({ a, l: Math.hypot(tg.x - h.x, tg.y - h.y) });
          if (angles.length >= (ev ? 3 : 1)) break;
        }
        for (const { a, l } of angles) {
          const ux = Math.cos(a), uy = Math.sin(a), reach = Math.min(len, l + 30);
          query(h.x, h.y, reach + 30, e => {
            const dx = e.x - h.x, dy = e.y - h.y, along = dx * ux + dy * uy;
            if (along < 0 || along > reach + e.r || Math.abs(dx * uy - dy * ux) > 18 + e.r) return;
            damage(e, (16 + ho.lvl * 6) * h.dmg * (ev ? 1.6 : 1) * TUNE('hook'), -ux * 520, -uy * 520);
            if (ev && Math.random() < .3) h.hp = Math.min(h.max, h.hp + 1);
          });
          PR.push({ k: 'hook', x: h.x, y: h.y - 16, a, len: reach, t: .28, evo: ev });
        }
        atkAnim('hook', h.x + Math.cos(angles[0].a) * 60); SFX.swing();
      }
    }
  }
  curKind = 'cold'; const cr = W8.cryo;
  if (cr) {
    cr.t -= dt;
    if (cr.t <= 0) {
      const ev = cr.evo, R = (58 + cr.lvl * 5) * h.area * (ev ? 1.25 : 1), seen = [];
      for (const e of E) { if (!e.dead && onScreen(e) && U.dist2(e, h) < 340 * 340) seen.push(e); if (seen.length >= 60) break; }
      if (!seen.length) cr.t = .2; else {
        cr.t = Math.max(1.6, 3.4 - cr.lvl * .2) * h.cd;
        const taken = [];
        for (let n = ev ? 2 : 1; n > 0; n--) {   // бьём туда, где мутантов гуще
          let best = null, most = -1;
          for (const c of seen) {
            if (taken.some(q => U.dist2(q, c) < R * R * 2)) continue;
            let k = 0; for (const e of seen) if (U.dist2(e, c) < R * R) k++;
            if (k > most) { most = k; best = c; }
          }
          if (!best) break;
          const cx = best.x, cy = best.y; taken.push({ x: cx, y: cy });
          PR.push({ k: 'ice', x: cx, y: cy, x0: h.x, y0: h.y - 22, R, t: .7, evo: ev, spin: Math.random() * 6.283 });
          query(cx, cy, R + 30, e => {
            if (Math.hypot(e.x - cx, e.y - cy) > R + e.r) return;
            const hold = (.9 + cr.lvl * .08) * (ev ? 1.6 : 1);
            if (!e.boss) e.slow = T + (hold + 1.2) * h.dur;
            damage(e, (7 + cr.lvl * 3) * h.dmg * (ev ? 1.6 : 1) * TUNE('cryo'), 0, 0, { stun: hold, ice: true });
          });
          FX.burst(cx, cy - 10, ev ? 26 : 18, { c: ['#eaffff', '#9fd8ff', '#6fb8e8'], min: 30, max: R * 2.4, up: 120, s: 5, glow: true, life: .5 });
        }
        atkAnim('cryo', h.x + (taken[0].x > h.x ? 60 : -60)); SFX.burst(.25, .25, 1800, 2);
      }
    }
  }
}

function projUpdate(dt) {
  const h = hero;
  for (const p of PR) {
    p.t -= dt;
    curKind = { sickle: 'cut', flask: 'acid', arrow: 'pierce', bell: 'blunt', mine: 'blast', hook: 'cut' }[p.k] || null;
    if (p.k === 'sickle') {
      p.rot += dt * 18;
      if (!p.back) { p.x += p.vx * dt; p.y += p.vy * dt; p.trav += 400 * dt; if (p.trav > p.out) p.back = true; }
      else { const dx = h.x - p.x, dy = h.y - 10 - p.y, l = Math.hypot(dx, dy) || 1; p.x += dx / l * 520 * dt; p.y += dy / l * 520 * dt; if (l < 20) p.t = 0; }
      query(p.x, p.y, 30, e => { if (e.sc > T) return; if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.r + 14) ** 2) { e.sc = T + .25; damage(e, p.dmg, p.vx * .15, p.vy * .15); } });
      if (Math.random() < .5) FX.parts.push({ x: p.x, y: p.y, z: 10, vx: 0, vy: 0, vz: 0, t: .25, life: .25, c: '#9fe8ff', s: 2, glow: true, grav: 0, drag: 0 });
    } else if (p.k === 'flask') {
      const k = 1 - p.t / p.dur; p.x = U.lerp(p.x0, p.tx, k); p.y = U.lerp(p.y0, p.ty, k); p.z = Math.sin(k * Math.PI) * 70; p.rot += dt * 14;
      if (p.t <= 0) {
        const r = (46 + p.lvl * 4) * h.area * (EV('potion') ? 1.5 : 1);
        if (EV('potion')) FX.burst(p.tx, p.ty, 16, { c: ['#d6ff3a', '#ffd23a', '#9dff4a'], max: 240, up: 200, s: 3.5, glow: true });
        HAZ.push({ evo: EV('potion'), x: p.tx, y: p.ty, r, t: (3 + p.lvl * .25) * h.dur, poison: true, dps: (8 + p.lvl * 3) * h.dmg * (EV('potion') ? 1.5 : 1) * TUNE('potion', p.lvl), tick: 0 });
        FX.burst(p.tx, p.ty, 14, { c: ['#6dff7a', '#3a8a3a', '#d8e8e0'], max: 180, up: 120, s: 3 });
        FX.burst(p.tx, p.ty, 4, { c: '#d8e8e0', max: 120, up: 160, s: 2 }); SFX.burst(.15, .2, 2400, 3);
      }
    } else if (p.k === 'arrow') {
      p.x += p.vx * dt; p.y += p.vy * dt;
      query(p.x, p.y, 24, e => { if (p.t <= 0 || p.hit.has(e)) return; if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.r + 6) ** 2) { p.hit.add(e); damage(e, p.dmg, p.vx * .08, p.vy * .08); if (p.rico > 0) { const n2 = E.filter(q => !q.dead && !p.hit.has(q) && U.dist2(q, e) < 260 * 260).sort((a, b) => U.dist2(a, e) - U.dist2(b, e))[0]; if (n2) { p.rico--; const a = Math.atan2(n2.y - e.y, n2.x - e.x); p.x = e.x; p.y = e.y; p.vx = Math.cos(a) * 900; p.vy = Math.sin(a) * 900; p.a = a; p.t = .5; FX.burst(e.x, e.y - 8, 6, { c: ['#ffd23a', '#fff3b0'], max: 200, up: 60, s: 2.5, glow: true, life: .25 }); return; } } if (--p.p <= 0) p.t = 0; } });
    } else if (p.k === 'mine') {
      p.arm -= dt; if (p.arm > 0) continue;
      let boom = p.t <= 0;
      if (!boom) query(p.x, p.y, 40, e => { if (!boom && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.r + 18) ** 2) boom = true; });
      if (boom) {
        p.t = 0; const R = (70 + p.lvl * 6) * h.area * (p.evo ? 1.35 : 1), dmg = (14 + p.lvl * 6) * h.dmg * (p.evo ? 1.25 : 1) * TUNE('mines', p.lvl, p.evo);
        query(p.x, p.y, R, e => { const dx = e.x - p.x, dy = e.y - p.y, l = Math.hypot(dx, dy) || 1; if (l < R + e.r) damage(e, dmg, dx / l * 260, dy / l * 260, p.evo ? { stun: 1 } : {}); });
        FX.ring(p.x, p.y, 10, R, p.evo ? '#ffd23a' : '#ffb347', .35, 8); FX.burst(p.x, p.y - 6, 22, { c: ['#fff3b0', '#ffb347', '#ff5a1a', '#4a4036'], max: 260, up: 220, s: 4, glow: true });
        FX.shake(.03); SFX.burst(.2, .25, 500, .8); TL.push({ x: p.x, y: p.y, r: R * 1.4, c: 'rgba(255,170,70,.8)', t: .25, life: .25 });
      }
    } else if (p.k === 'bell') {
      p.r = U.lerp(20, p.R, 1 - (p.t / .45) ** 2);
      query(p.x, p.y, p.r + 20, e => { if (p.hit.has(e)) return; const dx = e.x - p.x, dy = e.y - p.y, l = Math.hypot(dx, dy) || 1; if (Math.abs(l - p.r) < 22 + e.r) { p.hit.add(e); damage(e, p.dmg, dx / l * 320, dy / l * 320, EV('bell') ? { stun: 1 } : {}); } });
    }
  }
  PR = PR.filter(p => p.t > 0 || (p.k === 'mine' && p.arm > 0));
}

// ---------- ульты: срабатывают сами ----------
function ultWanted() {
  const h = hero; let near = 0, onScreen = 0;
  for (const e of E) { const d2 = U.dist2(e, h); if (d2 < 230 * 230) near++; if (Math.abs(e.x - h.x) < W / 2 && Math.abs(e.y - h.y) < H / 2) onScreen++; }
  const bossNear = boss && U.dist2(boss, h) < 340 * 340;
  if (h.ult === 'storm' || h.ult === 'wolves' || h.ult === 'balagan') return onScreen >= 14 || bossNear || (h.hp < h.max * .35 && onScreen >= 4);
  return near >= 10 || bossNear || (h.hp < h.max * .35 && near >= 3);
}

function ult() {
  if (S !== 'play' || hero.ultT > 0) return;
  const h = hero;
  h.ultT = h.ultCd; h.sqx = 1.3; h.sqy = .75;
  banner(DATA.heroes[h.id].ultName, true);
  if (h.ult === 'slam') {
    const R = 270 * h.area;
    FX.hitstop(130); FX.shake(.85); FX.flash('#ffd9a0', .18); SFX.slam(); U.vibrate([30, 30, 60]); RND.shock(...scr(h.x, h.y), 26);
    FX.decal(h.x, h.y, 'crack', 130, 5);
    FX.ring(h.x, h.y, 30, R, '#ffcf6a', .55, 14); FX.ring(h.x, h.y, 10, R * .6, '#fff', .35, 6);
    FX.burst(h.x, h.y, 50, { c: ['#6b5a45', '#8a7558', '#3a3026'], min: 120, max: 420, up: 240, s: 5, life: .9 });
    TL.push({ x: h.x, y: h.y, r: 520, c: 'rgba(255,190,110,.8)', t: .5, life: .5 });
    query(h.x, h.y, R, e => { const dx = e.x - h.x, dy = e.y - h.y, l = Math.hypot(dx, dy) || 1; if (l < R) damage(e, (70 + h.lvl * 6) * h.dmg, dx / l * 650, dy / l * 650, { stun: 1.3 }); });
    if (mastered(1)) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; HAZ.push({ x: h.x + Math.cos(a) * 130, y: h.y + Math.sin(a) * 90, r: 34, t: 4, fire: true, mine: true, crack: true, dps: (12 + h.lvl) * h.dmg, tick: 0 }); }
    if (mastered(2)) h.quake = .7;
  } else if (h.ult === 'mire') {
    HAZ.push({ x: h.x, y: h.y, r: 250 * h.area, t: 6, follow: mastered(1), boom: mastered(3), mire: true, poison: true, dps: (22 + h.lvl * 2) * h.dmg, tick: 0 });
    FX.ring(h.x, h.y, 20, 250 * h.area, '#6dff7a', .6, 10); FX.shake(.4); SFX.slam(); U.vibrate(40);
  } else if (h.ult === 'wolves') {
    const n = mastered(1) ? 5 : 3;
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n; ALLY.push({ x: h.x + Math.cos(a) * 30, y: h.y + Math.sin(a) * 30, t: mastered(2) ? 12 : 8, bite: 0, ph: 0, face: 1 }); }
    FX.burst(h.x, h.y, 30, { c: ['#9fe8ff', '#e8f8ff'], max: 260, up: 120, glow: true, grav: 0 }); SFX.tone(220, .9, 'sawtooth', .12, 1.8); U.vibrate(40);
  } else if (h.ult === 'storm') {
    for (let i = 0; i < (mastered(1) ? 20 : 12); i++) STRIKES.push({ t: .1 + i * .13 });
    FX.flash('rgba(160,210,255,.3)', .2); SFX.boss();
  } else if (h.ult === 'balagan') {
    for (const e of E) if (!e.boss && Math.abs(e.x - h.x) < W * .7 && Math.abs(e.y - h.y) < H * .7) e.charm = mastered(1) ? 8 : 5;
    FX.burst(h.x, h.y - 20, 60, { c: ['#b3261e', '#e8b04a', '#3a6a3a', '#5fb8ff'], max: 380, up: 260, s: 4, life: 1.1 });
    [523, 659, 784, 659, 880].forEach((f, i) => setTimeout(() => SFX.tone(f, .14, 'square', .08), i * 90)); U.vibrate(40);
  }
}

function alliesUpdate(dt) {
  for (const w of ALLY) {
    w.t -= dt; w.bite -= dt; w.ph += dt * 12;
    const tg = nearest(w.x, w.y, 500);
    const tx = tg ? tg.x : hero.x + 40, ty = tg ? tg.y : hero.y;
    const dx = tx - w.x, dy = ty - w.y, l = Math.hypot(dx, dy) || 1;
    w.x += dx / l * 320 * dt; w.y += dy / l * 320 * dt; if (Math.abs(dx) > 4) w.face = Math.sign(dx);
    if (tg && l < tg.r + 14 && w.bite <= 0) { w.bite = .35; damage(tg, (26 + hero.lvl * 2) * hero.dmg, dx / l * 120, dy / l * 120); }
    if (Math.random() < dt * 6) FX.parts.push({ x: w.x, y: w.y, z: 8, vx: 0, vy: 0, vz: 10, t: .4, life: .4, c: '#9fe8ff', s: 2.5, glow: true, grav: 0, drag: 0 });
  }
  ALLY = ALLY.filter(w => w.t > 0);
  for (const s2 of STRIKES) {
    s2.t -= dt;
    if (s2.t <= 0 && !s2.done) {
      s2.done = true;
      const pool = E.filter(e => Math.abs(e.x - hero.x) < W / 2 && Math.abs(e.y - hero.y) < H / 2);
      const tg = pool.length ? U.pick(pool) : { x: hero.x + U.rand(-150, 150), y: hero.y + U.rand(-150, 150) };
      BOLTS.push({ pts: [[tg.x + U.rand(-30, 30), tg.y - 600], [tg.x + U.rand(-20, 20), tg.y - 300], [tg.x + U.rand(-15, 15), tg.y - 120], [tg.x, tg.y]], t: .25, big: true });
      TL.push({ x: tg.x, y: tg.y, r: 170, c: 'rgba(170,215,255,.4)', t: .25, life: .25 });
      FX.decal(tg.x, tg.y, 'scorch', 30, 5); FX.shake(.25); SFX.burst(.3, .3, 300, .6);
      FX.burst(tg.x, tg.y, 14, { c: ['#cfeeff', '#fff'], max: 300, up: 200, glow: true, s: 2.5 });
      query(tg.x, tg.y, 70, e => { if (U.dist2(e, tg) < 70 * 70) damage(e, (80 + hero.lvl * 5) * hero.dmg, 0, 0, { stun: mastered(2) ? 1.5 : .5 }); });
    }
  }
  STRIKES = STRIKES.filter(s2 => !s2.done);
  for (const b of BOLTS) b.t -= dt; BOLTS = BOLTS.filter(b => b.t > 0);
}

// ---------- босс ----------
const aim = e => Math.atan2(hero.y - e.y, hero.x - e.x);
const mark = (x, y, r, t, extra) => HAZ.push({ press: true, x, y, r, t, life: t, ...extra });
const BOSS_ATK = {
  // Циклоп: луч из глаза, а вблизи топот вокруг себя
  cyclops(e, first) {
    if (first || Math.hypot(hero.x - e.x, hero.y - e.y) > 300) e.beam = { x: e.x, y: e.y - e.r * 2.1, a: Math.atan2(hero.y - (e.y - e.r * 2.1), hero.x - e.x), t: 1.05, fired: false };
    else { mark(e.x, e.y, 210, .95, { dmg: 24 }); SFX.tone(90, .5, 'sawtooth', .08, .5); }
  },
  // Капитан льдов: бросок якоря туда и обратно или веер ледяных шипов
  captain(e, first) {
    const a = aim(e);
    if (first) for (const da of e.phase === 1 ? [0] : [-.5, 0, .5]) HAZ.push({ anchor: true, x: e.x, y: e.y - 20, a: a + da, len: 460, t: 2, life: 2, wait: .65 });
    else for (const da of e.phase === 1 ? [-.42, 0, .42] : [-.8, -.4, 0, .4, .8]) for (let i = 1; i <= 5; i++) mark(e.x + Math.cos(a + da) * i * 85, e.y + Math.sin(a + da) * i * 85, 40, .55 + i * .17, { ice: true, dmg: 16 });
    SFX.tone(first ? 140 : 900, .3, 'square', .07, .5);
  },
  // Диспетчер: молнии по следам героя или кольцо тока с разрывом, в который надо встать
  dispatcher(e, first) {
    if (first) for (let i = 0; i < (e.phase === 1 ? 5 : 8); i++) mark(hero.x + (i ? U.rand(-150, 150) : 0), hero.y + (i ? U.rand(-120, 120) : 0), 55, .8 + i * .22, { zap: true, dmg: 17 });
    else {
      const gap = aim(e) + (Math.random() < .5 ? 1.2 : -1.2);
      for (let i = 0; i < (e.phase === 1 ? 1 : 2); i++) HAZ.push({ ring: true, x: e.x, y: e.y, r: 40, gap: gap + i * 1.6, gw: .62, wait: .6 + i * .9, t: 6, life: 6 });
      SFX.tone(1500, .4, 'sawtooth', .05, .3);
    }
  },
  // Директор парка: шагает ходулями к герою или швыряет шары; в ярости сам запускает аттракцион
  director(e, first) {
    if (first) {
      const a = aim(e);
      for (let i = 1; i <= (e.phase === 1 ? 4 : 6); i++) { const side = (i % 2 ? 1 : -1) * 42; mark(e.x + Math.cos(a) * i * 92 - Math.sin(a) * side, e.y + Math.sin(a) * i * 92 + Math.cos(a) * side, 60, .5 + i * .2, { dmg: 22 }); }
      SFX.tone(70, .5, 'square', .08, .6);
    } else {
      for (let i = 0; i < (e.phase === 1 ? 4 : 6); i++) EP.push({ ball: true, x0: e.x, y0: e.y - 90, tx: hero.x + (i ? U.rand(-130, 130) : 0), ty: hero.y + (i ? U.rand(-100, 100) : 0), t: -i * .12, dur: .9, x: e.x, y: e.y, z: 0 });
      const r = e.phase >= 2 && RIDES.filter(q => q.on <= 0).sort((p, q) => U.dist2(p, hero) - U.dist2(q, hero))[0];
      if (r && Math.hypot(r.x - hero.x, r.y - hero.y) < 620) { startRide(r); banner('Директор запускает аттракцион!'); }
    }
  },
};
function bossUpdate(e, dt) {
  if (e.phase === 1 && e.hp < e.mh * .5) {
    e.phase = 2; e.spd *= 1.3; FX.shake(.6); SFX.boss(); banner(MAP().bossName + ' в ярости');
  }
  if (e.beam) {
    const b = e.beam; b.t -= dt;
    if (b.t <= 0 && !b.fired) {
      b.fired = true; b.t = .5; SFX.beam(); FX.shake(.4); RND.shock(...scr(b.x, b.y), 16);
      const hx = hero.x - b.x, hy = hero.y - b.y, along = hx * Math.cos(b.a) + hy * Math.sin(b.a);
      const perp = Math.abs(-hx * Math.sin(b.a) + hy * Math.cos(b.a));
      if (along > 0 && along < 1100 && perp < 22 + hero.r) hurtHero(30);
    } else if (b.t <= 0 && b.fired) e.beam = null;
  } else {
    e.beamT -= dt;
    if (e.beamT <= 0) {
      e.beamT = e.phase === 1 ? 4 : 2.9;
      e.turn = !e.turn; // у каждого два приёма по очереди
      (BOSS_ATK[e.type] || BOSS_ATK.cyclops)(e, e.turn);
    }
  }
  if (e.phase === 2) {
    e.summonT -= dt;
    if (e.summonT <= 0) { e.summonT = 6; const a = Math.random() * 6.283, kin = { captain: 'icerat', dispatcher: 'hound', director: 'jester' }[e.type] || 'rat'; for (let i = 0; i < (kin === 'rat' || kin === 'icerat' ? 9 : 5); i++) spawnEnemy(kin, { a: a + U.rand(-.25, .25) }); }
  }
  $('bossfill').style.width = Math.max(0, e.hp / e.mh * 100) + '%';
}

function driverUpdate(e, dt) {
  if (e.phase === 1 && e.hp < e.mh * .66) { e.phase = 2; FX.shake(.4); SFX.boss(); banner('Машинист зовёт теней'); }
  if (e.phase === 2 && e.hp < e.mh * .33) { e.phase = 3; FX.shake(.5); SFX.boss(); banner('Машинист пустил все составы'); }
  // таран: замирает, светит фарой и несётся по прямой
  if (e.dash) {
    const d = e.dash; d.t -= dt;
    if (d.t > 0 && d.t < d.go) { e.x += Math.cos(d.a) * 640 * dt; e.y += Math.sin(d.a) * 640 * dt; if (Math.random() < dt * 30) FX.burst(e.x, e.y, 2, { c: ['#ffd23a', '#fff3b0'], max: 160, up: 60, s: 2.5, glow: true, life: .3 }); }
    if (d.t <= 0) e.dash = null;
  } else {
    e.dashT = (e.dashT ?? 3) - dt;
    if (e.dashT <= 0) { e.dashT = e.phase === 1 ? 4.2 : 3.2; e.dash = { a: Math.atan2(hero.y - e.y, hero.x - e.x), t: 1.9, go: 1.1 }; e.beam = { x: e.x, y: e.y - e.r, a: Math.atan2(hero.y - e.y, hero.x - e.x), t: .8, fired: true, warn: true }; }
  }
  if (e.beam && e.beam.warn) { e.beam.t -= dt; if (e.beam.t <= 0) e.beam = null; }
  if (e.phase >= 2) { e.summonT -= dt; if (e.summonT <= 0) { e.summonT = 7; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283; spawnEnemy('shade', { x: hero.x + Math.cos(a) * 200, y: hero.y + Math.sin(a) * 200 }); } } }
  $('bossfill').style.width = Math.max(0, e.hp / e.mh * 100) + '%';
}
function craneUpdate(e, dt) {
  if (e.phase === 1 && e.hp < e.mh * .66) { e.phase = 2; FX.shake(.6); SFX.boss(); banner('Механик врубил прессы'); }
  if (e.phase === 2 && e.hp < e.mh * .33) { e.phase = 3; e.spd *= 1.25; FX.shake(.8); SFX.boss(); banner('Механик сорвался: тревога до конца'); }
  if (e.phase === 3) alarm = Math.max(alarm, .5);
  // удар ковшом: метка у героя, через 1 с — удар
  e.slamT = (e.slamT ?? 2.5) - dt;
  if (e.slamT <= 0) { e.slamT = e.phase === 1 ? 3.2 : 2.6; HAZ.push({ press: true, bucket: true, x: hero.x + hero.vx * .4, y: hero.y + hero.vy * .4, r: 95, t: 1.1, life: 1.1 }); }
  if (e.phase >= 2) {
    e.prT = (e.prT ?? 1) - dt;
    if (e.prT <= 0) { e.prT = 5; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + Math.random(), r0 = U.rand(90, 240); HAZ.push({ press: true, x: hero.x + Math.cos(a) * r0, y: hero.y + Math.sin(a) * r0, r: 58, t: 1.6 + i * .12, life: 1.6 + i * .12 }); } }
  }
  if (e.phase === 3) {
    e.summonT -= dt;
    if (e.summonT <= 0) { e.summonT = 8; const a = Math.random() * 6.283; for (let i = 0; i < 14; i++) spawnEnemy('rat', { a: a + U.rand(-.25, .25) }); }
  }
  $('bossfill').style.width = Math.max(0, e.hp / e.mh * 100) + '%';
}
function motherUpdate(e, dt) {
  if (e.phase === 1 && e.hp < e.mh * .5) { e.phase = 2; e.spd *= 1.2; FX.shake(.6); SFX.boss(); banner(MAP().bossName + ' в ярости'); }
  e.eggT = (e.eggT ?? 3) - dt;
  if (e.eggT <= 0) {
    e.eggT = e.phase === 1 ? 7 : 5;
    const n = e.phase === 1 ? 3 : 4;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; spawnEnemy('leech', { x: e.x + Math.cos(a) * 70, y: e.y + Math.sin(a) * 50 }); }
    FX.burst(e.x, e.y - 20, 24, { c: ['#9dff4a', '#e8ffb0', '#5a8a2a'], max: 220, up: 200, s: 4, glow: true }); SFX.burst(.3, .3, 300, .6);
  }
  if (e.phase === 2) {
    e.floodT = (e.floodT ?? 2) - dt;
    if (e.floodT <= 0) {
      e.floodT = 6;
      for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, r0 = U.rand(60, 220); EP.push({ x0: e.x, y0: e.y - 40, tx: hero.x + Math.cos(a) * r0 * .5, ty: hero.y + Math.sin(a) * r0 * .5, t: -i * .15, dur: .9, x: e.x, y: e.y, z: 0 }); }
    }
  }
  $('bossfill').style.width = Math.max(0, e.hp / e.mh * 100) + '%';
}
function hurtHero(d) {
  const h = hero;
  if (h.inv > 0) return;
  const dmg = Math.max(1, d * (1 + T / 600) - h.armor - (h.gift === 'stone' && h.hp < h.max * (h.m >= 3 ? .7 : .5) ? (h.m >= 3 ? 5 : 3) : 0));
  h.hp -= dmg; h.inv = .5; h.sqx = 1.25; h.sqy = .8; feat.hitT = T;
  FX.hitstop(60); FX.shake(.35); FX.flash('rgba(200,30,30,.35)', .2); SFX.hurt(); U.vibrate(40);
  FX.burst(h.x, h.y - 16, 10, { c: ['#c43a2f', '#7a1a14'], max: 200 });
  if (h.hp <= 0) heroDown();
}
function heroDown() {
  const h = hero;
  if (h.revives > 0) {
      h.revives--; h.hp = h.max * .5; h.inv = 2;
      banner('Второй шанс'); FX.flash('#fff4c4', .35); FX.shake(.6); SFX.slam(); RND.shock(...scr(h.x, h.y), 30);
      for (const e of E) { const dx = e.x - h.x, dy = e.y - h.y, l = Math.hypot(dx, dy) || 1; if (l < 320 && !e.boss) { e.kx += dx / l * 500; e.ky += dy / l * 500; e.stun = 1.2; } }
  } else gameOver();
}

// луна-парк: карусели и горки с рубильниками. Дёрнул — крутится и бьёт всех под собой, героя тоже
const RIDE_R = 165, TRACK = 460, CART_V = 780, RIDE_SPIN = 8, RIDE_CD = 26, RIDE_PULL = .7, RIDE_WIND = .7;
let RIDES = [], ridesSaid = false;
const rideAt = r => { r.lx = r.x; r.ly = r.y + (r.kind === 'carousel' ? RIDE_R * .72 + 48 : 96); };
function resetRides() {
  RIDES = []; ridesSaid = false;
  if (MAP().park) RIDES = [['carousel', 250, -175], ['coaster', -150, 330], ['carousel', -520, -330], ['coaster', 560, -620]].map(([kind, x, y]) => ({ kind, x, y, R: RIDE_R, L: TRACK, on: 0, cd: 0, p: 0, wind: 0, a: 0, cart: -TRACK, dir: 1, pass: 0, heroT: 0 }));
  RIDES.forEach(rideAt);
}
const inRide = (r, x, y, pad) => r.kind === 'carousel' ? Math.hypot(x - r.x, (y - r.y) / .72) < RIDE_R + pad : Math.abs(x - r.x) < TRACK + pad && Math.abs(y - r.y) < 42 + pad;
ART.cleared = p => !!MAP().park && RIDES.some(r => inRide(r, p.x, p.y, 40) || Math.hypot(p.x - r.lx, p.y - r.ly) < 60);
function startRide(r) {
  r.wind = RIDE_WIND; r.on = r.kind === 'carousel' ? RIDE_SPIN : TRACK * 4 / CART_V; r.p = 0; r.cart = -TRACK; r.dir = 1; r.pass = 1;
  SFX.tone(220, .6, 'sawtooth', .1, 2.4); SFX.tone(660, .25, 'square', .06, 1.3);
}
// разные проходы и обороты бьют заново: у каждого врага своя отметка о последнем ударе
function rideHit(e, mark_, amount, kx, ky) {
  if (e.rideHit === mark_) return;
  e.rideHit = mark_; curKind = 'blunt'; damage(e, amount, kx, ky, { stun: .25 }); curKind = '';
}
function rideUpdate(dt) {
  if (!MAP().park) return;
  const h = hero;
  if (!ridesSaid && T > 1.5) { ridesSaid = true; banner('Дёрни рубильник — аттракцион заработает'); }
  RIDES.forEach((r, n) => {
    // ушёл далеко — аттракцион «переезжает» ближе, но не на соседний
    if (r.on <= 0 && Math.hypot(r.x - h.x, r.y - h.y) > 1500) {
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * 6.283, d = U.rand(650, 950), x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d;
        if (RIDES.some(q => q !== r && Math.hypot(q.x - x, q.y - y) < 620)) continue;
        r.x = x; r.y = y; r.cd = 0; r.p = 0; r.cart = -TRACK; rideAt(r); break;
      }
    }
    r.cd = Math.max(0, r.cd - dt);
    if (r.on <= 0) {
      const near = r.cd <= 0 && Math.hypot(h.x - r.lx, h.y - r.ly) < 46;
      r.p = near ? r.p + dt / RIDE_PULL : Math.max(0, r.p - dt * 2);
      if (r.p >= 1) startRide(r);
      return;
    }
    if (r.wind > 0) { r.wind -= dt; r.a += dt * .8; return; }
    r.on -= dt; r.heroT -= dt;
    if (r.kind === 'carousel') {
      r.a += dt * 3.2;
      const beat = n * 1000 + Math.floor(r.on / .5) + 1;
      for (const e of E) {
        if (e.dead || e.rise > 0 || !inRide(r, e.x, e.y, e.r * .5)) continue;
        const a = Math.atan2((e.y - r.y) / .72, e.x - r.x);
        rideHit(e, beat, (26 + T / 7) * (e.boss ? .5 : 1), -Math.sin(a) * 280, Math.cos(a) * 200);
      }
      if (r.heroT <= 0 && inRide(r, h.x, h.y, -10)) { r.heroT = 1; hurtHero(14); const a = Math.atan2(h.y - r.y, h.x - r.x); h.vx += Math.cos(a) * 400; h.vy += Math.sin(a) * 300; }
    } else {
      r.cart += r.dir * CART_V * dt;
      if (r.cart * r.dir >= TRACK) { r.cart = TRACK * r.dir; if (r.pass++ < 2) r.dir = -r.dir; else r.on = 0; }
      const cx0 = r.x + r.cart, key = n * 1000 + r.pass + 500 + Math.floor(T / 4) * 1e4;
      for (const e of E) if (!e.dead && !(e.rise > 0) && Math.abs(e.x - cx0) < 52 + e.r && Math.abs(e.y - r.y) < 40 + e.r) rideHit(e, key, (90 + T / 3) * (e.boss ? .6 : 1), r.dir * 500, (e.y < r.y ? -1 : 1) * 260);
      if (r.heroT <= 0 && Math.abs(h.x - cx0) < 52 && Math.abs(h.y - r.y) < 40) { r.heroT = .8; hurtHero(28); h.vy += (h.y < r.y ? -1 : 1) * 500; }
    }
    if (r.on <= 0) { r.on = 0; r.cd = RIDE_CD; r.cart = -TRACK; r.dir = 1; }
  });
}
// подсказки у рубильника: кольцо, пока тянешь, и отсчёт перезарядки
function drawRides(ox, oy) {
  if (!MAP().park) return;
  cx.save(); cx.textAlign = 'center'; cx.font = "700 11px 'PT Sans',sans-serif"; cx.lineWidth = 3;
  for (const r of RIDES) {
    const x = r.lx - ox, y = r.ly - oy; if (x < -60 || y < -80 || x > W + 60 || y > H + 80) continue;
    if (r.on > 0) continue;
    cx.strokeStyle = r.cd > 0 ? 'rgba(130,120,100,.6)' : 'rgba(255,210,58,.9)'; cx.lineWidth = 3;
    cx.beginPath(); cx.ellipse(x, y, 34, 17, 0, 0, 7); cx.stroke();
    if (r.p > 0) { cx.lineWidth = 6; cx.beginPath(); cx.ellipse(x, y, 34, 17, 0, -1.571, -1.571 + Math.min(1, r.p) * 6.283); cx.stroke(); }
    const s = r.cd > 0 ? Math.ceil(r.cd) + ' с' : Math.hypot(hero.x - r.lx, hero.y - r.ly) < 160 ? I18N.tr('Стой у рубильника') : '';
    if (s) { cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)'; cx.fillStyle = '#fff'; cx.strokeText(s, x, y + 32); cx.fillText(s, x, y + 32); }
  }
  cx.restore();
}

// ---------- спавн ----------
// блэкаут: три генератора; запуск — стоять рядом, после каждого сеть остывает
const GEN_R = 120, GEN_TIME = 12, GEN_WAIT = 45;
let GENS = [], genWait = 0, genSpawnT = 0, genSaid = false, dimT = 0, surgeT = 8, power = 0; // power — город снова со светом
const gensOn = () => GENS.filter(q => q.on).length;
function resetGens() {
  GENS = []; genWait = 0; genSpawnT = 0; genSaid = false; dimT = 0; surgeT = 8; power = 0;
  if (!MAP().gens) return;
  const a0 = Math.random() * 6.283;
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094 + U.rand(-.3, .3), l = U.rand(800, 950), q = { type: 'generator', x: Math.cos(a) * l, y: Math.sin(a) * l, s: 0, p: 0, on: false }; ART.collide(q, 60); GENS.push(q); }
  ART.extra = GENS;
}
function genUpdate(dt) {
  if (!MAP().gens) return;
  const h = hero;
  if (!genSaid && T > 1.5) { genSaid = true; banner('Темно! Найди и запусти три генератора'); }
  genWait = Math.max(0, genWait - dt); dimT = Math.max(0, dimT - dt);
  for (const q of GENS) {
    if (q.on) continue;
    const near = genWait <= 0 && Math.hypot(h.x - q.x, (h.y - q.y) / .72) < GEN_R;
    q.p = near ? q.p + dt / GEN_TIME : Math.max(0, q.p - dt / 40);
    if (near) {
      // шум запуска приманивает
      genSpawnT -= dt;
      if (genSpawnT <= 0 && E.length < 300) { genSpawnT = 1.4; for (let i = 0; i < 4 + gensOn() * 2; i++) spawnEnemy(i ? MAP().base : MAP().mid); }
    }
    if (q.p >= 1) {
      q.on = true; q.p = 1; const n = gensOn();
      FX.flash('rgba(255,230,150,.35)', .4); FX.shake(.4); FX.ring(q.x, q.y, 20, 420, '#ffe27a', .7, 10); SFX.slam();
      for (const e of E) { const dx = e.x - q.x, dy = e.y - q.y, l = Math.hypot(dx, dy) || 1; if (l < 300 && !e.boss) { e.kx += dx / l * 420; e.ky += dy / l * 420; e.stun = .8; } }
      if (n < 3) { genWait = GEN_WAIT; banner('Генератор запущен: ' + n + ' из 3'); }
      else if (T <= 240) achieve('electric');
    }
  }
  // все генераторы запущены и хозяин убит: свет остаётся до конца забега
  if (power || (bossSpawned && !boss && gensOn() === 3)) {
    if (!power) banner('Свет вернулся в город!');
    power = Math.min(1, power + dt / 1.2); dimT = 0;
  }
  // босс в ярости сажает напряжение
  if (!power && boss && !boss.dead && boss.phase >= 2) { surgeT -= dt; if (surgeT <= 0) { surgeT = 12; dimT = 5; banner('Диспетчер гасит свет!'); FX.flash('#000', .3); } }
}
function drawGens(ox, oy, t) {
  if (!MAP().gens) return;
  cx.save();
  cx.textAlign = 'center'; cx.font = "700 11px 'PT Sans',sans-serif"; cx.lineWidth = 3;
  const hx = hero.x - ox, hy = hero.y - oy;
  for (const q of GENS) {
    const x = q.x - ox, y = q.y - oy;
    if (q.on || x < -GEN_R || y < -GEN_R || x > W + GEN_R || y > H + GEN_R) continue;
    cx.strokeStyle = genWait > 0 ? 'rgba(140,140,140,.6)' : `rgba(255,226,122,${.6 + Math.sin(t * 4) * .15})`; cx.lineWidth = 2; cx.setLineDash([8, 7]);
    cx.beginPath(); cx.ellipse(x, y, GEN_R, GEN_R * .72, 0, 0, 7); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = 'rgba(0,0,0,.75)'; cx.fillRect(x - 32, y + 10, 64, 7); cx.fillStyle = '#ffe27a'; cx.fillRect(x - 31, y + 11, 62 * q.p, 5);
    const s = I18N.tr(genWait > 0 ? 'Сеть остывает: ' + Math.ceil(genWait) + ' с' : 'Стой рядом, чтобы запустить');
    cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.8)'; cx.strokeText(s, x, y + 32); cx.fillStyle = '#fff1c4'; cx.fillText(s, x, y + 32);
  }
  // стрелка к ближайшему выключенному
  const q = genWait <= 0 && GENS.filter(v => !v.on).sort((a, b) => U.dist2(a, hero) - U.dist2(b, hero))[0];
  if (q) {
    const x = q.x - ox, y = q.y - oy;
    if (x < 0 || y < 0 || x > W || y > H) {
      const a = Math.atan2(q.y - hero.y, q.x - hero.x), R0 = Math.min(W, H) * .32;
      cx.translate(hx + Math.cos(a) * R0, hy + Math.sin(a) * R0); cx.rotate(a);
      cx.fillStyle = '#ffe27a'; cx.strokeStyle = '#14110e'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(16, 0); cx.lineTo(-8, -11); cx.lineTo(-3, 0); cx.lineTo(-8, 11); cx.closePath(); cx.stroke(); cx.fill();
    }
  }
  cx.restore();
}
// порт: холод копится, греют только горящие бочки, а они догорают
const WARM = 115, FUEL = 11, FREEZE = 30;
let trapSaid = false;
let FIRES = [], cold = 0, fireT = 0, frostT = 0, snuffT = 8, coldSaid = false;
const warmAt = (f, x, y) => Math.hypot(x - f.x, (y - f.y) / .72) < WARM;
function addFire(x, y) { const f = { type: 'barrel', x, y, s: Math.random(), fuel: FUEL }; ART.collide(f, 22); FIRES.push(f); }
function resetIce() { trapSaid = false; FIRES = []; ART.extra = FIRES; cold = 0; fireT = 0; frostT = 0; snuffT = 8; coldSaid = false; if (MAP().ice) addFire(96, -40); }
function iceUpdate(dt) {
  if (!MAP().ice) return;
  const h = hero;
  if (!coldSaid && T > 1.5) { coldSaid = true; banner('Холодно! Грейся у горящих бочек'); }
  const f = FIRES.find(q => q.fuel > 0 && warmAt(q, h.x, h.y));
  if (f) { cold = Math.max(0, cold - dt / 3.5); f.fuel -= dt; } else cold = Math.min(1, cold + dt / FREEZE);
  for (let i = FIRES.length - 1; i >= 0; i--) {
    const q = FIRES[i];
    if (q.fuel <= 0) { FX.burst(q.x, q.y - 30, 14, { c: ['#8a8f99', '#c8ccd4', '#5a5f68'], max: 60, up: 90, s: 4, life: .9, grav: -30 }); if (q === f) banner('Бочка погасла. Ищи следующую'); FIRES.splice(i, 1); }
    else if (Math.hypot(q.x - h.x, q.y - h.y) > 1500) FIRES.splice(i, 1);
  }
  // рядом всегда есть куда бежать: держим две бочки
  fireT -= dt;
  if (fireT <= 0 && FIRES.filter(q => Math.hypot(q.x - h.x, q.y - h.y) < 900).length < 2) {
    fireT = 3; const a = Math.random() * 6.283, r0 = U.rand(380, 620); addFire(h.x + Math.cos(a) * r0, h.y + Math.sin(a) * r0);
  }
  if (cold >= 1) {
    frostT -= dt;
    feat.froze = true;
    if (frostT <= 0) { frostT = 1; h.hp -= h.max * .05; feat.hitT = T; FX.flash('rgba(120,180,255,.3)', .25); SFX.tone(160, .18, 'triangle', .07); if (h.hp <= 0) heroDown(); }
  } else frostT = 0;
  // босс в ярости задувает огонь
  if (boss && !boss.dead && boss.phase >= 2) {
    snuffT -= dt;
    if (snuffT <= 0) {
      snuffT = 9; const q = FIRES.slice().sort((a, b) => U.dist2(a, h) - U.dist2(b, h))[0];
      if (q) { q.fuel = Math.min(q.fuel, 1.2); banner('Капитан задувает огонь!'); FX.ring(q.x, q.y, 10, WARM, '#a9c8ff', .5, 8); }
    }
  }
}
function drawIce(ox, oy, t) {
  drawGens(ox, oy, t);
  if (!MAP().ice) return;
  cx.save();
  for (const f of FIRES) {
    const x = f.x - ox, y = f.y - oy, k = Math.max(0, f.fuel / FUEL);
    if (x < -WARM || y < -WARM || x > W + WARM || y > H + WARM) continue;
    cx.strokeStyle = `rgba(255,150,60,${.55 + Math.sin(t * 4) * .1})`; cx.lineWidth = 2; cx.setLineDash([8, 7]);
    cx.beginPath(); cx.ellipse(x, y, WARM, WARM * .72, 0, 0, 7); cx.stroke(); cx.setLineDash([]);
    // сколько ещё гореть
    cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fillRect(x - 20, y + 8, 40, 5); cx.fillStyle = '#ff9a3a'; cx.fillRect(x - 19, y + 9, 38 * k, 3);
  }
  // мороз по краям
  if (cold > .4) { const a = (cold - .4) * .9; const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7); g.addColorStop(0, 'rgba(170,210,255,0)'); g.addColorStop(1, `rgba(170,210,255,${a})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  // шкала холода под здоровьем
  const hx = hero.x - ox, hy = hero.y - oy;
  cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fillRect(hx - 22, hy + 25, 44, 6);
  cx.fillStyle = cold > .5 ? '#e8f4ff' : '#5fb8ff'; cx.fillRect(hx - 21, hy + 26, 42 * cold, 4);
  if (cold > .5) { cx.font = "700 11px 'PT Sans',sans-serif"; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)'; const s = I18N.tr(cold >= 1 ? 'ЗАМЕРЗАЕШЬ!' : 'Холодно'); cx.strokeText(s, hx, hy + 43); cx.fillStyle = '#dceeff'; cx.fillText(s, hx, hy + 43); }
  // стрелка к ближайшей бочке, когда пора греться
  const q = cold > .35 && FIRES.slice().sort((a, b) => U.dist2(a, hero) - U.dist2(b, hero))[0];
  if (q) {
    const x = q.x - ox, y = q.y - oy;
    if (x < 0 || y < 0 || x > W || y > H) {
      const a = Math.atan2(q.y - hero.y, q.x - hero.x), R0 = Math.min(W, H) * .32;
      cx.translate(hx + Math.cos(a) * R0, hy + Math.sin(a) * R0); cx.rotate(a);
      cx.fillStyle = '#ff9a3a'; cx.strokeStyle = '#14110e'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(16, 0); cx.lineTo(-8, -11); cx.lineTo(-3, 0); cx.lineTo(-8, 11); cx.closePath(); cx.stroke(); cx.fill();
    }
  }
  cx.restore();
}
let alarm = 0, alarmT = 60, pressT = 5, barrelT = 1;
// пригород: раз в минуту-полторы с неба падает ящик снабжения, за ним надо успеть
let SUPPLY = null, supplyT = 40;
const SUPPLY_LIFE = 22, SUPPLY_FALL = 1.4;
// подсказки только тому, кто ещё не сыграл ни одного забега
let TUT = null;
const TOUCH = matchMedia('(pointer:coarse)').matches;
const HINTS = [
  { text: TOUCH ? 'Веди пальцем по экрану, чтобы ходить' : 'Ходи стрелками, WASD или мышью', done: t => t.walked > 1.5 },
  { text: 'Оружие бьёт само. Не давай себя окружить', done: t => t.time > 6 },
  { text: 'Собирай кристаллы: за уровень дают новое умение', done: t => hero.lvl > 1 || t.time > 9 },
  { text: 'Прокачивай оружие и бери его пару: получится суперорудие', done: t => t.time > 7 },
  { text: 'Ульта снизу сработает сама, когда зарядится', done: t => t.time > 6 },
];
function tutUpdate(dt) {
  if (!TUT) return;
  TUT.time += dt; if (hero.moving) TUT.walked += dt;
  if (TUT.time < 2.5 || !HINTS[TUT.i].done(TUT)) return;
  TUT.i++; TUT.time = 0;
  if (TUT.i >= HINTS.length) { TUT = null; SAVE.commit({ tut: 1 }); }
}
function drawHint() {
  if (!TUT || S !== 'play') return;
  const words = I18N.tr(HINTS[TUT.i].text).split(' '), lines = [''];
  cx.save(); cx.font = "700 15px 'PT Sans',sans-serif"; cx.textAlign = 'center';
  const max = Math.min(300, W - 48);
  for (const w of words) { const s = lines[lines.length - 1], n = s ? s + ' ' + w : w; if (s && cx.measureText(n).width > max) lines.push(w); else lines[lines.length - 1] = n; }
  const bw = Math.max(...lines.map(s => cx.measureText(s).width)) + 28, bh = lines.length * 20 + 16, y = H - 130 - bh;
  cx.fillStyle = 'rgba(14,16,12,.88)'; cx.strokeStyle = '#e2b42a'; cx.lineWidth = 2;
  cx.fillRect(W / 2 - bw / 2, y, bw, bh); cx.strokeRect(W / 2 - bw / 2, y, bw, bh);
  cx.fillStyle = '#ece5d6'; lines.forEach((s, i) => cx.fillText(s, W / 2, y + 23 + i * 20));
  cx.restore();
}
function supplyUpdate(dt) {
  if (mapSel !== 'suburb') return;
  if (!SUPPLY) {
    supplyT -= dt;
    if (supplyT > 0 || boss) return;
    const a = Math.random() * 6.283, r0 = U.rand(420, 560);
    SUPPLY = { x: hero.x + Math.cos(a) * r0, y: hero.y + Math.sin(a) * r0, t: 0, got: 0 };
    banner('Ящик снабжения! Успей забрать'); SFX.tone(520, .5, 'triangle', .14, .6);
    return;
  }
  const c = SUPPLY; c.t += dt;
  if (c.t < SUPPLY_FALL) return;
  if (!c.landed) { c.landed = true; FX.shake(.2); SFX.burst(.25, .3, 220, .7); FX.burst(c.x, c.y, 18, { c: ['#8a8070', '#c8c0b0'], max: 200, up: 90, s: 4 }); }
  // забрать: постоять рядом полсекунды
  const near = (c.x - hero.x) ** 2 + (c.y - hero.y) ** 2 < 46 * 46;
  c.got = near ? c.got + dt : Math.max(0, c.got - dt);
  if (c.got >= .5) {
    for (let i = 0; i < 20; i++) dropItem(c.x + U.rand(-30, 30), c.y + U.rand(-30, 30), 'gold');
    if (!rule('noheal')) dropItem(c.x - 24, c.y, 'heal'); dropItem(c.x + 24, c.y, U.pick(['speed', 'rage', 'magnet', 'bomb']));
    for (let i = 0; i < 12; i++) dropGem(c.x + U.rand(-30, 30), c.y + U.rand(-20, 20), 5);
    FX.ring(c.x, c.y, 10, 130, '#ffd23a', .5, 8); SFX.chest(); banner('Припасы твои');
    SUPPLY = null; supplyT = U.rand(55, 80);
    if (++feat.supply >= 5) achieve('supply');
  } else if (c.t > SUPPLY_LIFE) {
    for (let i = 0; i < 6; i++) spawnEnemy('marauder', { x: c.x + U.rand(-50, 50), y: c.y + U.rand(-40, 40) });
    banner('Припасы растащили мародёры');
    SUPPLY = null; supplyT = U.rand(55, 80);
  }
}
// подземка: поезд-призрак по ближайшим рельсам
let trainT = 12, TRAIN = null;
function metroUpdate(dt) {
  if (!MAP().metro) return;
  if (TRAIN) {
    TRAIN.t += dt;
    if (TRAIN.t >= 0) {
      TRAIN.x += TRAIN.dir * 1500 * dt;
      const yc = TRAIN.y, L = 900;
      const inBand = (y, r) => Math.abs(y - yc) < 50 + r * .5, inX = x => TRAIN.dir > 0 ? x < TRAIN.x && x > TRAIN.x - L : x > TRAIN.x && x < TRAIN.x + L;
      if (inBand(hero.y, hero.r) && inX(hero.x) && !TRAIN.hitH) { TRAIN.hitH = true; hurtHero(30); hero.vy += (hero.y < yc ? -1 : 1) * 600; }
      for (const e of E) if (!e.dead && !e.boss && inBand(e.y, e.r) && inX(e.x)) { curKind = null; damage(e, 300 + T, 0, (e.y < yc ? -1 : 1) * 500); }
      if (Math.abs(TRAIN.x - hero.x) > 2600 && TRAIN.t > 1) TRAIN = null;
    }
    return;
  }
  trainT -= dt;
  if (trainT <= 0) {
    trainT = Math.max(7, 14 - T / 60) * (boss && boss.phase >= 3 ? .5 : 1);
    // ближайшие к герою рельсы
    const S = ART.CHUNK; let best = null;
    for (let cy = Math.floor(hero.y / S) - 2; cy <= Math.floor(hero.y / S) + 2; cy++) if (((cy % 3) + 3) % 3 === 1) { const yc = cy * S + S * .5; if (best === null || Math.abs(yc - hero.y) < Math.abs(best - hero.y)) best = yc; }
    if (best === null || Math.abs(best - hero.y) > H * .7) return;
    const dir = Math.random() < .5 ? 1 : -1;
    TRAIN = { y: best, dir, x: hero.x - dir * (W / 2 + 900), t: -2 };
    SFX.tone(110, 1.6, 'sawtooth', .06, .4);
  }
}
function factoryUpdate(dt) {
  iceUpdate(dt);
  metroUpdate(dt);
  supplyUpdate(dt);
  if (!MAP().factory) return;
  // тревога: раз в минуту, 12 секунд враги быстрее
  alarmT -= dt; if (alarm > 0) alarm -= dt;
  if (alarmT <= 0) { alarmT = 60; alarm = 12; banner('Тревога! Мутанты рвутся быстрее'); FX.flash('rgba(255,40,30,.25)', .3); SFX.boss(); }
  if (alarm > 0 && Math.random() < dt * 2) SFX.tone(alarm % 1 > .5 ? 620 : 480, .2, 'square', .04);
  // прессы: красный круг, через 1.8 c удар по всем внутри
  pressT -= dt;
  if (pressT <= 0) {
    pressT = Math.max(2.2, 5 - T / 120);
    const n = 1 + (T > 180 ? 1 : 0) + (alarm > 0 ? 1 : 0);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r0 = i ? U.rand(120, 300) : U.rand(0, 140); HAZ.push({ press: true, x: hero.x + Math.cos(a) * r0 + hero.vx * .6, y: hero.y + Math.sin(a) * r0 + hero.vy * .6, r: 62, t: 1.8, life: 1.8 }); }
  }
  // взрывные бочки вокруг: держим около 7
  barrelT -= dt;
  if (barrelT <= 0) {
    barrelT = 1.5;
    if (E.filter(e => e.type === 'xbarrel').length < 7) { const a = Math.random() * 6.283, r0 = U.rand(380, 640); const x = hero.x + Math.cos(a) * r0, y = hero.y + Math.sin(a) * r0; if (!ART.belt(x, y)) spawnEnemy('xbarrel', { x, y }); }
  }
}
function spawnUpdate(dt) {
  factoryUpdate(dt);
  genUpdate(dt);
  rideUpdate(dt);
  tutUpdate(dt);
  const mul = boss ? .5 : 1;
  spawnT -= dt;
  if (spawnT <= 0 && E.length < 320) {
    const th = THR();
    spawnT = Math.max(th ? .12 : .16, 1.05 - T / 140) / mul;
    const n = Math.round((1 + Math.floor(T / 50) + Math.floor(th * 1.5)) * ramp(LV().spawn));
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      const M = MAP(); spawnEnemy(T > 120 && r < .12 ? M.late : T > 55 && r < .4 ? M.mid : M.base);
    }
  }
  packT -= dt;
  const thN = Math.floor(THR());
  if (thN > threat) { threat = thN; banner('Угроза ' + threat + '. Мутанты звереют'); FX.flash('rgba(255,60,40,.18)', .2); SFX.tone(90, .5, 'sawtooth', .1, .6); }
  if (packT <= 0) { packT = Math.max(threat ? 6 : 9, 20 - T / 30); const a = Math.random() * 6.283, n = Math.round((8 + Math.floor(T / 25)) * (MAP().packMul || 1) * (rule('horde') ? 2 : 1)); for (let i = 0; i < n; i++) spawnEnemy(MAP().pack, { a: a + U.rand(-.22, .22) }); }
  eliteT -= dt;
  if (eliteT <= 0) { eliteT = Math.max(35, DATA.eliteEvery - threat * 10) / (rule('elite') ? 3 : 1); const types = T > 120 ? MAP().elites : MAP().elites.slice(0, 2); const e = spawnEnemy(U.pick(types), { elite: true }); banner(e.elite.name[0].toUpperCase() + e.elite.name.slice(1) + ' мутант'); }
  // победа отсчитывается игровым временем: открытое улучшение, ящик или пауза её только откладывают
  if (T - feat.hitT >= 180) achieve('untouched');
  if (winT > 0 && (winT -= dt) <= 0) victory();
  if (bossSpawned && !boss && bossNext && T >= bossNext) { bossNext = 0; bossN++; boss = spawnEnemy(MAP().boss); SFX.boss(); FX.shake(.5); $('bossbar').classList.add('on'); banner(MAP().bossName + ' вернулся — сильнее'); }
  if (!bossSpawned && (MAP().gens ? gensOn() === 3 : T >= DATA.bossAt)) {
    bossSpawned = true; boss = spawnEnemy(MAP().boss); SFX.boss(); FX.shake(.5);
    $('bossbar').querySelector('p').textContent = MAP().bossName;
    banner(MAP().bossName + (mapSel === 'swamp' ? ' поднимается из топи' : ' вышел на охоту')); $('bossbar').classList.add('on');
  }
}

// ---------- опыт и улучшения ----------
function gainXp(v) {
  const h = hero; h.xp += v * (h.gift === 'wisdom' ? 1.25 : 1) * h.xpm;
  while (h.xp >= h.next) { h.xp -= h.next; h.lvl++; h.next = DATA.xpNext(h.lvl); pendingLv++; }
}

function choices() {
  const wFull = Object.keys(W8).length >= DATA.slots, pFull = Object.keys(PS).length >= DATA.slots, out = [];
  for (const k of POOL.w) { const l = W8[k]?.lvl || 0; if (l >= DATA.weapons[k].max) continue; if (!l && wFull) continue; out.push({ kind: 'w', k, l }); }
  for (const k of POOL.p) { const l = PS[k] || 0; if (l >= DATA.passives[k].max) continue; if (!l && pFull) continue; out.push({ kind: 'p', k, l }); }
  const pick = []; while (pick.length < 3 && out.length) pick.push(out.splice(Math.random() * out.length | 0, 1)[0]);
  // редкие карточки: сразу +2 или +3 уровня (если есть куда расти)
  for (const c of pick) {
    const mx = (c.kind === 'w' ? DATA.weapons : DATA.passives)[c.k].max, room = mx - c.l, luck = hero.luck || 1;
    for (const r of DATA.rarity) if (room >= r.lv && Math.random() < r.ch * luck) { c.rar = r; break; }
  }
  return pick;
}
function applyChoice(c) {
  const times = c.rar && !c.dbl ? c.rar.lv : 1;
  for (let i = 0; i < times; i++) {
    if (c.kind === 'w') { if (!W8[c.k]) W8[c.k] = { lvl: 1, t: .2, sw: 0 }; else W8[c.k].lvl++; }
    else if (c.kind === 'p') { PS[c.k] = (PS[c.k] || 0) + 1; DATA.passives[c.k].apply(hero); }
  }
  if (c.rar && !c.dbl) { banner(c.rar.name + ' карточка: +' + c.rar.lv + ' уровня'); FX.ring(hero.x, hero.y, 10, 160, c.rar.id === 'leg' ? '#ffd23a' : '#7ad8ff', .6, 8); }
  else if (c.kind === 'gold') gold += 25;
  else if (c.kind === 'heal') hero.hp = hero.max;
  if (hero.gift === 'luck' && !c.dbl && (c.kind === 'w' || c.kind === 'p') && Math.random() < (mastered(3) ? .15 : .1)) {
    const lv = c.kind === 'w' ? W8[c.k].lvl : PS[c.k], mx = (c.kind === 'w' ? DATA.weapons : DATA.passives)[c.k].max;
    if (lv < mx) { applyChoice({ ...c, dbl: true, l: lv }); banner('Выгодная сделка: вдвойне'); }
  }
  renderSlots();
}
// формула суперорудия прямо на карточке: что уже есть и чего не хватает
function recipeHint(wk, c) {
  if (!wk || !DATA.evolutions[wk] || !WOPEN(wk)) return '';
  const e = DATA.evolutions[wk], lvl = W8[wk]?.lvl || 0, has = !!PS[e.needs];
  const pair = c.kind === 'w' ? has : lvl > 0 && !has;
  return `<small class="frm${pair ? ' hot' : ''}">${pair ? '<strong>Пара к твоему!</strong>' : ''}<span><img src="${ICON(wk)}" alt=""><u>${lvl}/${DATA.weapons[wk].max}</u><u>+</u><img src="${ICON(e.needs)}" alt=""><u>${has ? 'есть' : 'нет'}</u><u>=</u><strong>${e.name}</strong></span></small>`;
}
function cardHTML(c, i) {
  let name, desc, tag, ic;
  const to = c.l + (c.rar ? c.rar.lv : 1);
  if (c.kind === 'w') { const d = DATA.weapons[c.k]; name = d.name; desc = c.l ? d.up : d.base; tag = (c.rar ? `${c.rar.name}: сразу до ур. ${to}` : c.l ? `Ур. ${c.l + 1} из ${d.max}` : 'Новое оружие') + ' · ' + KNAME[WKIND[c.k]]; ic = c.k; }
  else if (c.kind === 'p') { const d = DATA.passives[c.k]; name = d.name; desc = d.desc; tag = c.rar ? `${c.rar.name}: сразу до ур. ${to}` : c.l ? `Ур. ${c.l + 1} из ${d.max}` : 'Новое снаряжение'; ic = c.k; }
  else if (c.kind === 'gold') { name = 'Горсть гаек'; desc = '+25 гаек'; tag = 'Всё собрано'; ic = 'gold'; }
  else { name = 'Живая вода'; desc = 'Полное исцеление'; tag = 'Всё собрано'; ic = 'heal'; }
  const hint = c.kind === 'w' ? recipeHint(c.k, c) : c.kind === 'p' ? recipeHint(Object.keys(DATA.evolutions).find(k => DATA.evolutions[k].needs === c.k), c) : '';
  return `<button class="card${c.kind === 'p' ? ' pas' : ''}${c.rar ? ' r-' + c.rar.id : ''}" data-i="${i}" style="animation-delay:${i * 70}ms"><img src="${ICON(ic)}" alt=""><span><b>${name}</b><em>${desc}</em><i>${tag}</i>${hint}</span></button>`;
}
let curChoices = [];
function levelUp() {
  S = 'up'; joy.on = false; SFX.level();
  FX.ring(hero.x, hero.y, 10, 120, '#5ff5e0', .5, 8);
  curChoices = choices();
  if (!curChoices.length) {
    if (hero.hp >= hero.max) {  // всё собрано и здоровье полное — без окна, просто гайки
      gold += 25; S = 'play'; pendingLv--; toast('Уровень ' + hero.lvl + '. Брать нечего — держи 25 гаек');
      if (pendingLv > 0) setTimeout(levelUp, 120);
      return;
    }
    curChoices = [{ kind: 'gold' }, { kind: 'heal' }];
  }
  $('upLvl').textContent = 'Уровень ' + hero.lvl;
  { const w = Object.keys(W8).length, p = Object.keys(PS).length; $('upSub').textContent = `Оружие ${w} из ${DATA.slots} · снаряжение ${p} из ${DATA.slots}`; }
  $('cards').innerHTML = curChoices.map(cardHTML).join('');
  $('reroll').style.display = hero.rerolls > 0 ? '' : 'none'; $('reroll').textContent = 'Другие карточки (' + hero.rerolls + ')';
  show('up');
}
$('cards').addEventListener('click', e => {
  const b = e.target.closest('.card'); if (!b || S !== 'up') return;
  applyChoice(curChoices[+b.dataset.i]); pendingLv--; hide('up'); S = 'play';
  if (pendingLv > 0) setTimeout(levelUp, 120);
});

$('skipUp').onclick = () => {
  if (S !== 'up') return;
  gold += 5; pendingLv--; hide('up'); S = 'play'; toast('+5 гаек, без обид');
  if (pendingLv > 0) setTimeout(levelUp, 120);
};
$('reroll').onclick = () => {
  if (S !== 'up' || hero.rerolls <= 0) return;
  hero.rerolls--; curChoices = choices(); if (!curChoices.length) curChoices = hero.hp < hero.max ? [{ kind: 'gold' }, { kind: 'heal' }] : [{ kind: 'gold' }];
  $('cards').innerHTML = curChoices.map(cardHTML).join('');
  $('reroll').style.display = hero.rerolls > 0 ? '' : 'none'; $('reroll').textContent = 'Другие карточки (' + hero.rerolls + ')';
};
// ---------- зелья ----------
function pickup(k) {
  const h = hero, d = DATA.pickups[k];
  banner(d.name + ': ' + d.desc[0].toLowerCase() + d.desc.slice(1), true); FX.ring(h.x, h.y, 10, 70, d.col, .45, 6);
  if (k === 'heal') { h.hp = Math.min(h.max, h.hp + 40); feat.healed = true; SFX.level(); }
  else if (k === 'magnet') { for (const g of GEMS) if (g.kind === 'xp') g.pull = true; SFX.tone(300, .5, 'sine', .2, 3); }
  else if (k === 'bomb') {
    FX.hitstop(110); FX.shake(.7); FX.flash('#ffd9a0', .2); SFX.slam(); U.vibrate(50); RND.shock(...scr(h.x, h.y), 30);
    for (const e of E) if (Math.abs(e.x - h.x) < W / 2 + 40 && Math.abs(e.y - h.y) < H / 2 + 40) { const l = Math.hypot(e.x - h.x, e.y - h.y) || 1; damage(e, 90 + T / 3, (e.x - h.x) / l * 300, (e.y - h.y) / l * 300); }
  } else {
    const b = BUFFS[k];
    if (b && b.until > T) b.until = T + d.buff;
    else { BUFFS[k] = { until: T + d.buff }; if (k === 'speed') { h.spd *= 1.4; h.cd *= .7; } if (k === 'rage') h.dmg += .5; }
    SFX.level();
  }
}
let BUFFS = {};
function buffsUpdate() {
  const h = hero;
  for (const k in BUFFS) if (BUFFS[k].until <= T) { if (k === 'speed') { h.spd /= 1.4; h.cd /= .7; } if (k === 'rage') h.dmg -= .5; delete BUFFS[k]; }
  $('buffs').innerHTML = Object.keys(BUFFS).map(k => `<span class="buff" style="--c:${DATA.pickups[k].col}"><img src="${ICON('p_' + k)}" alt="">${Math.ceil(BUFFS[k].until - T)}</span>`).join('');
}

// ---------- суперорудия ----------
const evoReady = k => W8[k] && !W8[k].evo && W8[k].lvl >= DATA.weapons[k].max && DATA.evolutions[k] && PS[DATA.evolutions[k].needs];
const readyNotified = new Set();
function renderRecipes(inRun) {
  $('recList').innerHTML = '<ol class="howto"><li>Бери новое оружие, когда растёт уровень: всего до четырёх</li>' + (inRun ? '<li>В этом забеге только эти пары: в следующем будут другие</li>' : '<li>В каждом забеге свои шесть пар из этого списка</li>') + '<li>Прокачай оружие до 8 и возьми его пару из этого списка</li><li>Победи большого мутанта и подбери ящик: оружие станет суперорудием</li></ol>' + (inRun ? POOL.w : Object.keys(DATA.evolutions)).map(k => {
    const e = DATA.evolutions[k], w = DATA.weapons[k], p = DATA.passives[e.needs];
    let st = '';
    if (inRun) {
      const wl = W8[k]?.lvl || 0, pl = PS[e.needs] || 0;
      st = W8[k]?.evo ? '<em class="done">Собрано</em>' : evoReady(k) ? '<em class="go">Готово — вскрой ящик элиты</em>' : `<em>${w.name} ${wl}/8 · ${p.name} ${pl ? 'есть' : 'нет'}</em>`;
    }
    if (!WOPEN(k)) return `<div class="rec lock"><div class="eq"><img src="${ICON(k)}" alt=""><b>+</b><img src="${ICON(e.needs)}" alt=""><b>=</b><img class="ev" src="${ICON(k)}" alt=""></div><div class="rt"><strong>${e.name}</strong><span>Нужен чертёж: ${w.name}</span><p>Чертежи выпадают из ящиков элиты и с боссов</p></div></div>`;
    return `<div class="rec"><div class="eq"><img src="${ICON(k)}" alt=""><b>+</b><img src="${ICON(e.needs)}" alt=""><b>=</b><img class="ev" src="${ICON(k)}" alt=""></div><div class="rt"><strong>${e.name}</strong><span>${w.name} 8 ур. + ${p.name}</span><p>${e.desc}</p>${st}</div></div>`;
  }).join('');
}

// ---------- сундук ----------
// в ящике всегда выбирает игрок: два улучшения по очереди, а если готовы суперорудия — какое собрать
const CHEST_PICKS = 2;
let chestCards = [], chestLeft = 0, chestHead = '';
function openChest() {
  S = 'chest'; joy.on = false; SFX.chest(); FX.shake(.2);
  const ready = Object.keys(W8).filter(evoReady);
  chestHead = '';
  if (ready.length > 1) {
    chestLeft = 0; chestCards = ready.map(k => ({ kind: 'evo', k }));
    chestView('Выбери суперорудие', chestCards.map((c, i) => { const e = DATA.evolutions[c.k]; return `<button class="card" data-i="${i}" style="animation-delay:${i * 70}ms"><img src="${ICON(c.k)}" alt=""><span><b>${e.name}</b><em>${e.desc}</em></span></button>`; }));
  } else if (ready.length) evolve(ready[0]);
  else {
    gold += 20;
    const bp = findBlueprint(false);
    chestHead = (bp ? `<p class="evo">Чертёж: ${DATA.weapons[bp].name}</p><p>Теперь это оружие будет попадаться в вылазках</p>` : '') + '<p>+20 гаек</p>';
    chestLeft = CHEST_PICKS; chestPick();
  }
  renderSlots(); show('chest');
}
// body — заголовок окна; с карточками кнопки «Беру» нет, закрывает только выбор
function chestView(title, cards) {
  $('chestBody').innerHTML = `<h3>${title}</h3>${chestHead}<div class="picks">${cards.join('')}</div>`;
  $('chestOk').style.display = 'none';
}
function chestPick() {
  chestCards = choices();
  if (chestCards.length) return chestView(`Улучшение ${CHEST_PICKS - chestLeft + 1} из ${CHEST_PICKS}`, chestCards.map(cardHTML));
  $('chestBody').innerHTML = `<img src="${ICON('chest')}" alt=""><h3>Что внутри</h3>${chestHead}`;
  $('chestOk').style.display = '';
}
function evolve(ek) {
  const ev = DATA.evolutions[ek]; W8[ek].evo = true;
  setTimeout(() => {
    const h = hero; FX.flash('#ffe6a8', .45); FX.shake(.7); FX.hitstop(150); SFX.slam(); setTimeout(() => SFX.chest(), 150); U.vibrate([40, 40, 80]);
    RND.shock(...scr(h.x, h.y), 34);
    for (let i = 0; i < 3; i++) FX.ring(h.x, h.y, 10 + i * 20, 260 + i * 80, i % 2 ? '#fff3b0' : '#ffd23a', .6 + i * .15, 12 - i * 3);
    FX.burst(h.x, h.y - 20, 80, { c: ['#ffd23a', '#fff3b0', '#ff9a2a'], min: 120, max: 480, up: 320, s: 4.5, glow: true, life: 1.2 });
    TL.push({ x: h.x, y: h.y, r: 520, c: 'rgba(255,210,90,.9)', t: .8, life: .8 });
    banner('Суперорудие: ' + ev.name);
  }, 50);
  $('chestBody').innerHTML = `<img class="evoimg" src="${ICON(ek)}" alt=""><h3>Собрал!</h3><p class="evo">${ev.name}</p><p>${ev.desc}</p>`;
  $('chestOk').style.display = '';
  FX.flash('#ffe6a8', .3);
}
$('chestBody').addEventListener('click', e => {
  const b = e.target.closest('.card'); if (!b || S !== 'chest') return;
  const c = chestCards[+b.dataset.i]; if (!c) return;
  chestCards = [];
  if (c.kind === 'evo') { evolve(c.k); renderSlots(); return; }
  applyChoice(c);
  if (--chestLeft > 0) chestPick(); else closeChest();
});
function closeChest() { hide('chest'); S = 'play'; if (pendingLv > 0) levelUp(); }
$('chestOk').onclick = closeChest;

// ---------- обновление ----------
function update(dt) {
  T += dt;
  const h = hero;
  // движение с разгоном
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 6) { const k = Math.min(1, l / 55); mx = dx / l * k; my = dy / l * k; } }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  let slow = 1;
  if (ART.water(h.x, h.y)) { slow = .88; if (h.moving && Math.random() < dt * 10) FX.burst(h.x, h.y + 6, 2, { c: ['#9dff4a', '#5a8a4a'], max: 40, up: 50, s: 2, life: .35 }); }
  for (const z of HAZ) if (z.mud && (z.x - h.x) ** 2 + ((z.y - h.y) / .6) ** 2 < z.r * z.r) slow = .6;
  if (cold > .5) slow *= 1 - (cold - .5) * .7;
  const a = 1 - Math.exp(-dt * (ART.ice(h.x, h.y) ? 2.2 : 14));
  if (h.root > T) slow = 0;
  h.vx += (mx * h.spd * slow - h.vx) * a; h.vy += (my * h.spd * slow - h.vy) * a;
  h.x += h.vx * dt; h.y += h.vy * dt;
  { const bv = ART.belt(h.x, h.y); if (bv) h.x += bv * dt; }
  ART.collide(h, h.r);
  const sp = Math.hypot(h.vx, h.vy); h.moving = sp > 20;
  if (Math.abs(h.vx) > 10) h.face = Math.sign(h.vx);
  if (h.moving) h.dir = Math.abs(h.vy) > Math.abs(h.vx) * 1.15 ? (h.vy < 0 ? 'up' : 'down') : 'side';
  if (h.atk > 0) h.atk = Math.max(0, h.atk - dt);
  if (h.moving) { h.step += dt * sp / 14; if (Math.random() < dt * 8) FX.burst(h.x, h.y + 6, 1, { c: '#3a3328', max: 30, up: 30, s: 2, life: .4, grav: 100 }); }
  h.sqx = U.lerp(h.sqx, 1, 1 - Math.exp(-dt * 12)); h.sqy = U.lerp(h.sqy, 1, 1 - Math.exp(-dt * 12));
  if (h.quake > 0 && (h.quake -= dt) <= 0) {
    const R = 320 * h.area; curKind = 'blunt'; FX.shake(.6); SFX.slam(); FX.ring(h.x, h.y, 40, R, '#ff9a3a', .5, 12);
    query(h.x, h.y, R, e => { const dx = e.x - h.x, dy = e.y - h.y, l = Math.hypot(dx, dy) || 1; if (l < R) damage(e, (35 + h.lvl * 3) * h.dmg, dx / l * 450, dy / l * 450, { stun: .8 }); });
    curKind = null;
  }
  if (TRAIL && h.moving) {   // след остаётся позади по ходу бега
    h.trail = (h.trail || 0) + dt * 28;
    const l = Math.hypot(h.vx, h.vy) || 1, bx = -h.vx / l * 16, by = -h.vy / l * 10;
    while (h.trail >= 1) { h.trail--; FX.burst(h.x + bx + U.rand(-10, 10), h.y + by + U.rand(-4, 16), 1, { c: TRAIL.cols, min: 10, max: 34, up: 60, up0: 10, z: 3, s0: 4, s: 6.5, life: 1, glow: Math.random() < .12, grav: -10 }); }
  }
  h.inv -= dt; h.ultT = Math.max(0, h.ultT - dt); h.hp = Math.min(h.max, h.hp + h.regen * dt);
  cam.x += (h.x - cam.x) * (1 - Math.exp(-dt * 9)); cam.y += (h.y - cam.y) * (1 - Math.exp(-dt * 9));

  spawnUpdate(dt);
  buildGrid();
  weaponUpdate(dt);
  projUpdate(dt);
  curKind = null;
  alliesUpdate(dt);
  curKind = 'blunt';
  for (const q of HAM) {
    q.t += dt;
    if (q.t >= .23 && !q.hit) {
      q.hit = true;
      const R0 = (62 + q.lvl * 5) * h.area * (q.evo ? 1.25 : 1), dmg = (12 + q.lvl * 4) * h.dmg * (q.evo ? 1.5 : 1) * TUNE('mace', q.lvl, q.evo);
      query(q.x, q.y, R0 + 20, e => { const dx = e.x - q.x, dy = e.y - q.y, l = Math.hypot(dx, dy) || 1; if (l < R0 * .8 + e.r) damage(e, dmg, dx / l * 150, dy / l * 150, q.evo ? { stun: .8 } : {}); });
      FX.burst(q.x, q.y, 14, { c: ['#8a7a62', '#6b5d4a', '#a89a82'], min: 60, max: 200, up: 130, s: 4, life: .55 });
      FX.ring(q.x, q.y, 10, R0 * .8, 'rgba(255,200,110,.6)', .35, 6); FX.decal(q.x, q.y, 'crack', 26, 2.5); FX.shake(.06); SFX.burst(.18, .3, 180, .8);
    }
  }
  HAM = HAM.filter(q => q.t < .7);
  if ((T * 4 | 0) !== ((T - dt) * 4 | 0)) buffsUpdate();
  if ((T / 15 | 0) !== ((T - dt) / 15 | 0)) bank();
  const evN = Object.values(W8).filter(w => w.evo).length;
  if (evN && Math.random() < dt * (6 + evN * 4)) { const a = Math.random() * 6.283, r0 = U.rand(14, 30); FX.parts.push({ x: h.x + Math.cos(a) * r0, y: h.y - 10 + Math.sin(a) * r0 * .6, z: U.rand(0, 30), vx: 0, vy: 0, vz: U.rand(30, 60), t: .8, life: .8, c: U.pick(['#ffd23a', '#fff3b0', '#ff9a2a']), s: 2.5, glow: true, grav: -10, drag: 1 }); }
  if (h.ultT <= 0 && ultWanted()) ult();

  curKind = null;
  // враги
  for (const e of E) {
    if (e.dead) continue;
    e.fl -= dt; e.sq = U.lerp(e.sq, 1, 1 - Math.exp(-dt * 10));
    const dx = h.x - e.x, dy = h.y - e.y, l = Math.hypot(dx, dy) || 1;
    const spd = e.spd * (e.slow > T ? .4 : 1) * (alarm > 0 && !e.boss ? 1.35 : 1);
    if (e.charm > 0) {
      e.charm -= dt;
      if (!e.tgt || e.tgt.dead || Math.random() < dt) { let b = null, bd = 260 * 260; for (const o of E) { if (o === e || o.dead) continue; const d2 = U.dist2(o, e); if (d2 < bd) { bd = d2; b = o; } } e.tgt = b; }
      if (e.tgt) { const tx = e.tgt.x - e.x, ty = e.tgt.y - e.y, tl = Math.hypot(tx, ty) || 1; e.vx = tx / tl * spd; e.vy = ty / tl * spd; e.x += e.vx * dt; e.y += e.vy * dt; e.ph += dt * spd / 9; if (tl < e.r + e.tgt.r + 4 && (e.cb || 0) < T) { e.cb = T + .5; damage(e.tgt, 14 + T / 20); } }
      if (Math.random() < dt * 4) FX.burst(e.x, e.y - e.r * 2.2, 1, { c: ['#b3261e', '#e8b04a', '#5fb8ff'], max: 30, up: 40, s: 2.5, life: .5, grav: 60 });
      e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-dt * 8); e.ky *= Math.exp(-dt * 8);
      continue;
    }
    if (e.rise > 0) { e.rise -= dt; continue; }
    const bv = ART.belt(e.x, e.y); if (bv && !e.boss) e.x += bv * dt;
    const dd = DATA.enemies[e.type];
    if (dd.barrel) { if (l > 1100) e.dead = true; continue; }
    if (dd.shade) {  // тень: исчезает и выходит у героя за спиной
      e.tpT = (e.tpT ?? U.rand(3, 5)) - dt;
      if (e.tpT <= 0 && l < 520) { e.tpT = U.rand(4.5, 6.5); FX.burst(e.x, e.y - 14, 14, { c: ['#0a0c10', '#3a4a5a', '#7af0ff'], max: 160, up: 120, s: 4, life: .5 });
        const bx = -(h.vx || h.face), by = -(h.vy || 0), bl = Math.hypot(bx, by) || 1; e.x = h.x + bx / bl * 95 + U.rand(-20, 20); e.y = h.y + by / bl * 95 + U.rand(-20, 20); e.stun = .35;
        FX.burst(e.x, e.y - 14, 14, { c: ['#0a0c10', '#3a4a5a', '#7af0ff'], max: 160, up: 120, s: 4, life: .5 }); SFX.tone(240, .12, 'sawtooth', .05); }
    }
    if (dd.trapper) {  // обходчик: ставит капканы на пути
      e.trT = (e.trT ?? U.rand(2, 4)) - dt;
      if (e.trT <= 0 && l < 420) { e.trT = U.rand(4.5, 6.5); HAZ.push({ trap: true, x: e.x + dx / l * 40, y: e.y + dy / l * 40, r: 16, t: 14 }); if (!trapSaid) { trapSaid = true; banner('Обходчики ставят капканы. Не наступай'); } }
    }
    if (dd.blind && !(h.moving || l < 70)) {  // слепой: слышит только шаги
      e.ph += dt * 2; e.x += Math.sin(T * 1.3 + e.ph) * 20 * dt; e.y += Math.cos(T * 1.1 + e.ph) * 20 * dt;
      e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-dt * 8); e.ky *= Math.exp(-dt * 8); e.vx = 0;
      if (l < e.r + h.r) { const push = (e.r + h.r - l); e.x -= dx / l * push; e.y -= dy / l * push; }
      continue;
    }
    if (dd.bomber) {
      if (e.fuse !== undefined) { e.fuse -= dt; e.fl = Math.sin(e.fuse * 40) > 0 ? .05 : 0; if (e.fuse <= 0) { e.blown = true; e.dead = true; boomAt(e.x, e.y, 80, 40 * hero.dmg, 15 * (1 + threat * DATA.threatDmg)); } continue; }
      if (l < 46) { e.fuse = .45; SFX.tone(1400, .3, 'square', .06); continue; }
    }
    if (dd.welder) {
      e.wT = (e.wT ?? U.rand(1.5, 3)) - dt;
      if (e.weld) {
        const w = e.weld; w.t -= dt;
        if (w.t < 0 && w.t > -1.1) {  // струя огня
          if (Math.random() < dt * 60) FX.burst(e.x + Math.cos(w.a) * 14, e.y - 16 + Math.sin(w.a) * 14, 1, { c: ['#fff3b0', '#ffb347', '#ff5a1a'], min: 380, max: 520, up: 10, s: 5, life: .38, glow: true, grav: -20, dir: w.a, spread: .12 });
          const hx = h.x - e.x, hy = h.y - e.y, along = hx * Math.cos(w.a) + hy * Math.sin(w.a), perp = Math.abs(-hx * Math.sin(w.a) + hy * Math.cos(w.a));
          if (along > 0 && along < 200 && perp < 18 + h.r && h.inv <= 0) hurtHero(e.dmg);
        }
        if (w.t <= -1.1) { e.weld = null; e.wT = U.rand(3, 4.5); }
        continue;
      }
      if (e.wT <= 0 && l < 190 && onScreen(e)) { e.weld = { a: Math.atan2(dy, dx), t: .8 }; e.vx = dx; continue; }
    }
    if (e.spitT !== undefined) {
      e.spitT -= dt;
      if (l < 210 && e.stun <= 0) { e.vx = -dx / l * spd * .6; e.vy = -dy / l * spd * .6; e.x += e.vx * dt; e.y += e.vy * dt; e.ph += dt * 6; }
      if (e.spitT <= 0 && l < 340) { e.spitT = U.rand(4, 5.5); e.vx = dx; EP.push({ ball: dd.ball, x0: e.x, y0: e.y - 14, tx: h.x, ty: h.y, t: 0, dur: .7, x: e.x, y: e.y, z: 0 }); SFX.burst(.12, .15, 900, 2); }
      if (l < 210) { e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-dt * 8); e.ky *= Math.exp(-dt * 8); if (l < e.r + h.r && h.inv <= 0) hurtHero(e.dmg); continue; }
    }
    if (e.stun > 0) e.stun -= dt;
    else { e.vx = dx / l * spd; e.vy = dy / l * spd; e.x += e.vx * dt; e.y += e.vy * dt; e.ph += dt * spd / 9; }
    e.x += e.kx * dt; e.y += e.ky * dt; const kd = Math.exp(-dt * 8); e.kx *= kd; e.ky *= kd;
    if (e.burn > T) { e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = .4; curKind = 'fire'; damage(e, (2 + (W8.flamer?.lvl || 1)) * hero.dmg * TUNE('flamer')); if (Math.random() < .6) FX.burst(e.x, e.y - e.r, 2, { c: ['#ffb347', '#ff5a1a'], max: 40, up: 80, s: 2.5, glow: true, life: .4 }); } }
    if (e.boss) (e.type === 'mother' ? motherUpdate : e.type === 'crane' ? craneUpdate : e.type === 'driver' ? driverUpdate : bossUpdate)(e, dt);
    if (e.elite?.id === 'fire' && Math.random() < dt * 3) { HAZ.push({ x: e.x, y: e.y, r: 18, t: 2.5, fire: true }); }
    if (l < e.r + h.r) {
      if (h.inv <= 0 && e.dmg > 0) { if (h.thorns) damage(e, h.thorns * h.dmg, -dx / l * 160, -dy / l * 160); hurtHero(e.dmg); if (DATA.enemies[e.type].heal) e.hp = Math.min(e.mh, e.hp + e.mh * .25); }
      const push = (e.r + h.r - l); e.x -= dx / l * push; e.y -= dy / l * push;
    }
    if (l > 1500 && !e.boss && !e.elite) e.dead = true;
  }
  // предметы держат и врагов: упёрся — обходит сбоку. Боссы идут напролом
  for (const e of E) {
    if (e.dead || e.boss || e.rise > 0 || e.type === 'xbarrel') continue;
    const p = ART.collide(e, e.r * .6); if (!p) continue;
    const side = (h.y - p.y) * (e.x - p.x) - (h.x - p.x) * (e.y - p.y) < 0 ? 1 : -1, l = Math.hypot(e.x - p.x, e.y - p.y) || 1;
    if (!(e.stun > 0)) { e.x += (e.y - p.y) / l * side * e.spd * .8 * dt; e.y -= (e.x - p.x) / l * side * e.spd * .8 * dt; }
  }
  // расталкивание по сетке
  for (const e of E) {
    if (e.dead) continue;
    query(e.x, e.y, e.r * 2, o => {
      if (o === e) return;
      const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy) || .01, m = e.r + o.r;
      if (d < m) { const k = (m - d) / d * (o.boss ? .9 : .5); e.x += dx * k * .5; e.y += dy * k * .5; }
    });
  }
  E = E.filter(e => !e.dead);

  // плевки жаб
  for (const b of EP) {
    b.t += dt; const k = Math.min(1, b.t / b.dur);
    b.x = U.lerp(b.x0, b.tx, k); b.y = U.lerp(b.y0, b.ty, k); b.z = Math.sin(k * Math.PI) * 60;
    if (k >= 1 && !b.done) { b.done = true; HAZ.push({ x: b.tx, y: b.ty, r: 26, t: 1.2, acid: true }); FX.burst(b.tx, b.ty, 10, { c: ['#9dff4a', '#d6ff3a'], max: 140, up: 90, s: 3, glow: true }); if (U.dist2(b, hero) < 30 * 30) hurtHero(7); }
  }
  EP = EP.filter(b => !b.done);
  // опасные зоны
  for (const z of HAZ) {
    z.t -= dt;
    if (z.press && z.t <= 0 && !z.done) {
      z.done = true;
      query(z.x, z.y, z.r + 30, e => { if (!e.boss && (e.x - z.x) ** 2 + ((e.y - z.y) / .65) ** 2 < (z.r + e.r) ** 2) damage(e, 80 + T / 3, 0, 0, { stun: 1 }); });
      if ((hero.x - z.x) ** 2 + ((hero.y - z.y) / .65) ** 2 < (z.r + hero.r * .5) ** 2) hurtHero(z.dmg || 16);
      FX.burst(z.x, z.y, 26, { c: z.ice ? ['#cfefff', '#8fd8ff', '#fff'] : z.zap ? ['#fff3b0', '#ffe27a', '#fff'] : ['#8a8070', '#c8c0b0', '#ffb347'], max: 260, up: 160, s: 4, glow: !!(z.ice || z.zap) });
      if (z.zap) BOLTS.push({ pts: [[z.x + U.rand(-30, 30), z.y - 600], [z.x + U.rand(-20, 20), z.y - 300], [z.x + U.rand(-15, 15), z.y - 120], [z.x, z.y]], t: .25, big: true });
      else FX.decal(z.x, z.y, 'crack', z.r * .8, 5);
      FX.shake(z.bucket ? .15 : .05); SFX.slam();
    }
    if (z.anchor || z.ring) {
      if (!boss) z.t = 0;
      else if (z.wait > 0) { z.wait -= dt; z.t = z.life; }
      else if (z.anchor) {
        const k = 1 - Math.max(0, z.t) / z.life, far = Math.sin(k * Math.PI) * z.len;
        z.hx = z.x + Math.cos(z.a) * far; z.hy = z.y + Math.sin(z.a) * far;
        if ((hero.x - z.hx) ** 2 + (hero.y - 10 - z.hy) ** 2 < (26 + hero.r) ** 2) hurtHero(24);
      } else {
        z.r += 250 * dt; if (z.r > 620) z.t = 0;
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(hero.y - z.y, hero.x - z.x) - z.gap), Math.cos(Math.atan2(hero.y - z.y, hero.x - z.x) - z.gap)));
        if (Math.abs(Math.hypot(hero.x - z.x, hero.y - z.y) - z.r) < 14 + hero.r * .4 && off > z.gw) hurtHero(20);
      }
    }
    curKind = z.poison ? 'acid' : z.fire && z.mine ? 'fire' : null;
    if (z.trap && !z.done && (z.x - h.x) ** 2 + (z.y - h.y) ** 2 < (z.r + h.r * .6) ** 2) { z.done = true; z.t = .6; h.root = T + .9; hurtHero(8); FX.burst(z.x, z.y, 10, { c: ['#8a7a6a', '#c8c0b0'], max: 120, up: 60, s: 3 }); SFX.tone(160, .1, 'square', .08); }
    if (z.follow) { z.x = h.x; z.y = h.y; }
    if (z.boom && z.t <= 0) boomAt(z.x, z.y, z.r, (60 + h.lvl * 5) * h.dmg, 0);
    if (z.poison) {
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = .5;
        query(z.x, z.y, z.r, e => { if ((e.x - z.x) ** 2 + ((e.y - z.y) / .65) ** 2 < z.r * z.r) { if (hero.gift === 'eye') { e.vuln = T + .7; e.vk = mastered(2) ? 1.3 : 1.15; } if (z.mire) e.slow = T + .6; damage(e, z.dps * .5); } });
      }
      if (Math.random() < dt * (z.mire ? 14 : 3)) { const a = Math.random() * 6.283, rr = Math.random() * z.r; FX.burst(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr * .65, 1, { c: '#6dff7a', min: 2, max: 8, up: 40, up0: 20, s: 3, life: .6, glow: true, grav: -10 }); }
    }
    if (z.fire && z.mine) { z.tick -= dt; if (z.tick <= 0) { z.tick = .4; query(z.x, z.y, z.r + 20, e => { if ((e.x - z.x) ** 2 + (e.y - z.y) ** 2 < (z.r + e.r) ** 2) { damage(e, z.dps * .4); e.burn = Math.max(e.burn || 0, T + 1.5); } }); } }
    if (z.fire) { if (!z.mine && (z.x - h.x) ** 2 + (z.y - h.y) ** 2 < (z.r + h.r) ** 2) hurtHero(8); if (Math.random() < dt * 6) FX.burst(z.x + U.rand(-8, 8), z.y, 1, { c: ['#ff7a2f', '#ffd23a'], min: 5, max: 20, up: 60, up0: 30, s: 3, life: .5, glow: true, grav: -40 }); }
  }
  HAZ = HAZ.filter(z => z.t > 0);

  // кристаллы
  comboT -= dt; if (comboT <= 0) combo = 0;
  for (const g of GEMS) {
    g.z += g.vz * dt; g.vz -= 500 * dt; if (g.z < 0) { g.z = 0; g.vz = -g.vz * .3; }
    g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= Math.exp(-dt * 5); g.vy *= Math.exp(-dt * 5);
    const dx = h.x - g.x, dy = h.y - 8 - g.y, d = Math.hypot(dx, dy) || 1;
    if (d < h.mag || g.pull) { g.pull = true; g.sp = (g.sp || 120) + 900 * dt; g.x += dx / d * g.sp * dt; g.y += dy / d * g.sp * dt; }
    if (d < h.r + 8) {
      g.got = true;
      if (g.kind === 'xp') { gainXp(g.v); combo++; comboT = .6; SFX.gem(combo); }
      else if (g.kind === 'gold') { gold += (rule('horde') ? 2 : 1) + (Math.random() < LV().gold - 1 ? 1 : 0); SFX.gem(combo + 6); }
      else pickup(g.kind);
    }
  }
  GEMS = GEMS.filter(g => !g.got);

  // сундуки
  for (const c of CHESTS) { c.t += dt; if ((c.x - h.x) ** 2 + (c.y - h.y) ** 2 < 30 * 30) { c.got = true; openChest(); } }
  CHESTS = CHESTS.filter(c => !c.got);

  for (const l of TL) l.t -= dt; TL = TL.filter(l => l.t > 0);
  FX.update(dt);
  if (pendingLv > 0 && S === 'play') levelUp();
}

// ---------- отрисовка: мир в WebGL (render.js), поверх — 2D-слой интерфейса ----------
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
const scr = (x, y) => [x - cam.x + W / 2, y - cam.y + H / 2];
let fogC = null, darkC = null;
function drawDark(ox, oy, t) {
  // темнота: видно вокруг героя и у фонарей
  if (!darkC || darkC.width !== cx.canvas.width) { darkC = document.createElement('canvas'); darkC.width = cx.canvas.width; darkC.height = cx.canvas.height; }
  const d = darkC.getContext('2d'), k = darkC.width / W;
  d.setTransform(k, 0, 0, k, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
  d.fillStyle = 'rgba(4,6,10,.86)'; d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { const g = d.createRadialGradient(x, y, r * .25, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); };
  hole(hero.x - ox, hero.y - oy - 10, (dimT > 0 ? 140 : 250) * (hero.area || 1) ** .3 + Math.sin(t * 3) * 4, 1);
  for (const q of GENS) hole(q.x - ox, q.y - oy - 20, q.on ? 420 : 110, q.on ? .95 : .75);
  const S = ART.CHUNK;
  for (let cy = Math.floor(oy / S); cy <= Math.floor((oy + H) / S); cy++) for (let cx2 = Math.floor(ox / S); cx2 <= Math.floor((ox + W) / S); cx2++) for (const p of ART.props(cx2, cy)) if (p.type === 'slamp') hole(p.x - ox, p.y - oy - 40, 170, .9);
  for (const e of E) if (e.boss || e.elite) hole(e.x - ox, e.y - oy - e.r, e.r * 3, .7);
  for (const c of CHESTS) hole(c.x - ox, c.y - oy, 90, .9);
  if (TRAIN) hole(TRAIN.x - ox, TRAIN.y - oy - 30, 260, .9);
  for (const z of HAZ) if (z.press || z.poison) hole(z.x - ox, z.y - oy, z.r * 1.4, .6);
  d.strokeStyle = 'rgba(0,0,0,.8)'; d.lineWidth = 56; // электрическое кольцо видно и в темноте
  for (const z of HAZ) if (z.ring) { d.beginPath(); d.arc(z.x - ox, z.y - oy, z.r, z.gap + z.gw, z.gap - z.gw + 6.283); d.stroke(); }
  d.setTransform(1, 0, 0, 1, 0, 0);
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1 - power; cx.drawImage(darkC, 0, 0); cx.restore();
  // поезд: предупреждение и сам состав
  if (TRAIN) {
    const y = TRAIN.y - oy;
    if (TRAIN.t < 0) { const a = .25 + (Math.sin(t * 18) > 0 ? .25 : 0); cx.fillStyle = `rgba(255,40,30,${a})`; cx.fillRect(0, y - 52, W, 104); cx.fillStyle = '#fff'; cx.font = "700 14px 'PT Sans',sans-serif"; cx.textAlign = 'center'; cx.fillText(I18N.tr('ПОЕЗД!'), W / 2, y - 60); }
    const im = ART.img.prop_train;
    if (im) { const h2 = 150, w2 = im.width * h2 / im.height, x0 = TRAIN.x - ox; cx.save(); if (TRAIN.dir < 0) { cx.translate(x0, 0); cx.scale(-1, 1); cx.translate(-x0, 0); } for (let k = 0; k < 2; k++) { cx.drawImage(im, x0 - w2 * (k + 1) + 40 * k, y - h2 * .62, w2, h2); cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(x0 - 30, y - 40, 10, x0 - 30, y - 40, 240); g.addColorStop(0, 'rgba(255,230,140,.55)'); g.addColorStop(1, 'rgba(255,230,140,0)'); cx.fillStyle = g; cx.fillRect(x0 - 280, y - 290, 520, 500); cx.globalCompositeOperation = 'source-over'; } cx.restore(); }
  }
}
function draw(t, dt) {
  const [sx, sy] = FX.offset();
  const ox = cam.x - W / 2 + sx, oy = cam.y - H / 2 + sy;
  R.draw({ SUPPLY, RIDES: MAP().park ? RIDES : null, EP, hero, E, PR, GEMS, CHESTS, HAZ, TL, FLIES, ALLY, BOLTS, HAM, boss, W8, S, W, H }, ox, oy, t, dt);

  cx.clearRect(0, 0, W, H);
  if (S !== 'menu') drawLoot(ox, oy); // до темноты: в Блэкауте подписи видно только там, где светло
  if (MAP().dark && S !== 'menu') drawDark(ox, oy, t);
  FX.drawNums(cx, ox, oy);
  if (S !== 'menu') {
    const hx = hero.x - ox, hy = hero.y - oy;
    cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fillRect(hx - 22, hy + 18, 44, 6);
    cx.fillStyle = hero.hp / hero.max < .3 ? '#ff4433' : '#d8362c'; cx.fillRect(hx - 21, hy + 19, 42 * Math.max(0, hero.hp) / hero.max, 4);
    for (const e of E) if (e.elite) { const ex = e.x - ox, ey = e.y - oy; if (ex < -40 || ey < -80 || ex > W + 40 || ey > H + 40) continue; cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fillRect(ex - 22, ey - e.r * 2.8, 44, 5); cx.fillStyle = e.elite.col; cx.fillRect(ex - 21, ey - e.r * 2.8 + 1, 42 * e.hp / e.mh, 3); }
  }
  cx.drawImage(vign, 0, 0, W, H);
  if (S !== 'menu') drawMarkers(ox, oy, t);
  if (mapSel === 'swamp' && S !== 'menu') {
    if (!fogC || fogC.width !== W) { fogC = U.canvas(W, H)[0]; const fx = fogC.getContext('2d'), g = fx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .22, W / 2, H / 2, Math.hypot(W, H) * .55); g.addColorStop(0, 'rgba(120,150,90,0)'); g.addColorStop(1, 'rgba(120,150,90,.32)'); fx.fillStyle = g; fx.fillRect(0, 0, W, H); }
    cx.globalAlpha = .85 + Math.sin(t * .7) * .1; cx.drawImage(fogC, 0, 0); cx.globalAlpha = 1;
  }
  if (S === 'play' && hero.hp / hero.max < .3) { cx.fillStyle = `rgba(160,10,10,${.15 + Math.sin(t * 6) * .07})`; cx.fillRect(0, 0, W, H); }
  if (FX.flashT > 0) { cx.globalAlpha = Math.min(1, FX.flashT * 5); cx.fillStyle = FX.flashC; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
  if (joy.on && S === 'play') {
    cx.strokeStyle = 'rgba(236,231,218,.45)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(joy.ox, joy.oy, 55, 0, 7); cx.stroke();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy), k = l > 55 ? 55 / l : 1;
    cx.fillStyle = 'rgba(236,231,218,.6)'; cx.beginPath(); cx.arc(joy.ox + dx * k, joy.oy + dy * k, 22, 0, 7); cx.fill();
  }
}

// ---------- сундуки: столб света, стрелки к тем, что за экраном, и мини-карта ----------
const chestIco = new Image(); chestIco.src = 'assets/icons/chest.png';
// ящик снабжения: парашют, пока падает, круг подбора и таймер на земле, стрелка из-за края
function drawSupply(ox, oy, t) {
  const c = SUPPLY; if (!c) return;
  const x = c.x - ox, y = c.y - oy, z = Math.max(0, 1 - c.t / SUPPLY_FALL) * 320, left = Math.max(0, Math.ceil(SUPPLY_LIFE - c.t));
  cx.save(); cx.textAlign = 'center'; cx.font = "700 13px 'PT Sans',sans-serif";
  if (x > -40 && y > -40 && x < W + 40 && y < H + 40) {
    if (z > 0) {
      const py = y - z - 62;
      cx.strokeStyle = 'rgba(236,231,218,.8)'; cx.lineWidth = 1.5;
      for (const dx of [-30, -10, 10, 30]) { cx.beginPath(); cx.moveTo(x + dx, py); cx.lineTo(x + dx * .4, y - z - 26); cx.stroke(); }
      cx.fillStyle = '#c4581d'; cx.beginPath(); cx.arc(x, py, 32, Math.PI, 0); cx.fill();
      cx.fillStyle = '#ece7da'; cx.beginPath(); cx.arc(x, py, 32, Math.PI * 1.33, Math.PI * 1.66); cx.lineTo(x, py); cx.fill();
    } else {
      cx.strokeStyle = 'rgba(95,184,255,.9)'; cx.lineWidth = 3;
      cx.beginPath(); cx.ellipse(x, y, 46, 22, 0, 0, 7); cx.stroke();
      cx.lineWidth = 6; cx.beginPath(); cx.ellipse(x, y, 46, 22, 0, -1.571, -1.571 + Math.min(1, c.got / .5) * 6.283); cx.stroke();
      cx.fillStyle = left <= 5 ? '#ff6a5a' : '#fff'; cx.fillText(left, x, y - 46);
    }
  } else {
    const Tp = SAT() + 150, cx0 = W / 2, cy0 = (Tp + H - 100) / 2, a = Math.atan2(y - cy0, x - cx0), ca = Math.cos(a), sa = Math.sin(a);
    const k = Math.min(ca > 0 ? (W - 34 - cx0) / ca : ca < 0 ? (34 - cx0) / ca : 1e9, sa > 0 ? (H - 100 - cy0) / sa : sa < 0 ? (Tp - cy0) / sa : 1e9);
    cx.translate(cx0 + ca * k, cy0 + sa * k);
    cx.fillStyle = 'rgba(20,17,14,.85)'; cx.strokeStyle = '#5fb8ff'; cx.lineWidth = 2.5;
    cx.beginPath(); cx.arc(0, 0, 19, 0, 7); cx.fill(); cx.stroke();
    cx.save(); cx.rotate(a); cx.fillStyle = '#5fb8ff'; cx.beginPath(); cx.moveTo(29, 0); cx.lineTo(20, -7); cx.lineTo(20, 7); cx.fill(); cx.restore();
    if (chestIco.complete) cx.drawImage(chestIco, -14, -14, 28, 28);
    cx.fillStyle = '#5fb8ff'; cx.fillText(left + ' с', 0, 34);
  }
  cx.restore();
}
function drawMarkers(ox, oy, t) {
  const pad = 34;
  drawIce(ox, oy, t);
  drawRides(ox, oy);
  drawSupply(ox, oy, t);
  drawHint();
  if (DAILY) {  // правило дня всё время перед глазами
    const r = DAILY.rule, y = SAT() + 72;
    cx.save(); cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)';
    cx.font = "700 12px 'PT Sans',sans-serif"; cx.fillStyle = '#8fd0ff';
    const a = I18N.tr(r.name); cx.strokeText(a, W / 2, y); cx.fillText(a, W / 2, y);
    if (T < 12) {
      cx.font = "700 11px 'PT Sans',sans-serif"; cx.textAlign = 'left';
      [['− ' + I18N.tr(r.bad), '#ffb0a0'], ['+ ' + I18N.tr(r.good), '#b8f09a']].forEach(([s, c], i) => { cx.fillStyle = c; cx.strokeText(s, 12, y + 50 + i * 14); cx.fillText(s, 12, y + 50 + i * 14); });
    }
    cx.restore();
  }
  if (alarm > 0) { const a = (.18 + Math.sin(t * 9) * .1) * Math.min(1, alarm); const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(255,30,20,0)'); g.addColorStop(1, `rgba(255,30,20,${a})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  for (const c of CHESTS) {
    const x = c.x - ox, y = c.y - oy;
    if (x > -40 && y > -40 && x < W + 40 && y < H + 40) {
      // столб света над сундуком
      const g = cx.createLinearGradient(0, y - 230, 0, y);
      g.addColorStop(0, 'rgba(255,215,90,0)'); g.addColorStop(1, `rgba(255,215,90,${.38 + Math.sin(t * 4) * .1})`);
      cx.globalCompositeOperation = 'lighter'; cx.fillStyle = g; cx.fillRect(x - 16, y - 230, 32, 226);
      cx.strokeStyle = `rgba(255,220,110,${.8 - (t * 1.2 % 1) * .8})`; cx.lineWidth = 3;
      cx.beginPath(); cx.ellipse(x, y, 20 + (t * 1.2 % 1) * 40, (20 + (t * 1.2 % 1) * 40) * .45, 0, 0, 7); cx.stroke();
      cx.globalCompositeOperation = 'source-over';
    } else {
      // стрелка у края экрана
      // рамка, в которой живут стрелки: ниже верхней панели и выше полосы ульты
      const L = pad, Rr = W - pad, Tp = SAT() + 150, B = H - 100, cx0 = W / 2, cy0 = (Tp + B) / 2;
      const a = Math.atan2(y - cy0, x - cx0), ca = Math.cos(a), sa = Math.sin(a);
      const k = Math.min(ca > 0 ? (Rr - cx0) / ca : ca < 0 ? (L - cx0) / ca : 1e9, sa > 0 ? (B - cy0) / sa : sa < 0 ? (Tp - cy0) / sa : 1e9);
      const px = cx0 + ca * k, py = cy0 + sa * k, bob = Math.sin(t * 6) * 3;
      cx.save(); cx.translate(px + Math.cos(a) * bob, py + Math.sin(a) * bob);
      cx.fillStyle = 'rgba(20,17,14,.85)'; cx.strokeStyle = '#ffd23a'; cx.lineWidth = 2.5;
      cx.beginPath(); cx.arc(0, 0, 19, 0, 7); cx.fill(); cx.stroke();
      cx.save(); cx.rotate(a); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.moveTo(29, 0); cx.lineTo(20, -7); cx.lineTo(20, 7); cx.fill(); cx.restore();
      if (chestIco.complete) cx.drawImage(chestIco, -14, -14, 28, 28);
      const d = Math.round(Math.hypot(c.x - hero.x, c.y - hero.y) / 10);
      cx.font = "700 11px 'PT Sans',sans-serif"; cx.textAlign = 'center'; cx.fillStyle = '#ffd23a'; cx.fillText(I18N.tr(d + ' м'), 0, 33);
      cx.restore();
    }
  }
  drawMinimap(t);
}
let _sat = null; const SAT = () => _sat ?? (_sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0);
addEventListener('resize', () => { _sat = null; });
// значки мини-карты: картинка самого предмета в круглой рамке своего цвета
const BADGES = {}, PICK_IMG = {};
for (const k in DATA.pickups) { PICK_IMG[k] = new Image(); PICK_IMG[k].src = 'assets/icons/p_' + k + '.png'; }
function badge(key, im, col) {
  if (BADGES[key]) return BADGES[key];
  if (!im || !im.complete || !im.width) return null;
  const [c, x] = U.canvas(60, 60); x.imageSmoothingQuality = 'high';
  x.fillStyle = 'rgba(20,17,14,.95)'; x.strokeStyle = col; x.lineWidth = 5;
  x.beginPath(); x.arc(30, 30, 27, 0, 7); x.fill(); x.stroke();
  const k = 50 / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
  x.drawImage(im, 30 - w / 2, 30 - h / 2, w, h);
  return (BADGES[key] = c);
}
// под лежащей находкой — кольцо её цвета и подпись, чтобы не гадать, что выпало
function drawLoot(ox, oy) {
  cx.save(); cx.textAlign = 'center'; cx.font = "700 11px 'PT Sans',sans-serif"; cx.lineJoin = 'round';
  const used = [];
  for (const g of GEMS) {
    const d = DATA.pickups[g.kind]; if (!d || g.pull) continue;
    const x = g.x - ox, y = g.y - oy;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    cx.strokeStyle = d.col; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(x, y + 9, 17, 7, 0, 0, 7); cx.stroke();
    const name = I18N.tr(d.tag), half = cx.measureText(name).width / 2 + 3;
    let ty = y + 28; // вещи лежат кучно — подписи раздвигаем вниз, а не печатаем друг на друге
    while (used.some(u => Math.abs(u.x - x) < u.half + half && Math.abs(u.y - ty) < 12)) ty += 12;
    used.push({ x, y: ty, half });
    cx.strokeStyle = 'rgba(0,0,0,.85)'; cx.lineWidth = 3; cx.strokeText(name, x, ty); cx.fillStyle = d.col; cx.fillText(name, x, ty);
  }
  cx.restore();
}
function drawMinimap(t) {
  const r = Math.min(52, W * .13), mx = W - r - 12, my = SAT() + 108 + r, R = 1100, k = r / R;
  cx.save();
  cx.beginPath(); cx.arc(mx, my, r, 0, 7); cx.fillStyle = 'rgba(14,12,10,.62)'; cx.fill();
  cx.lineWidth = 2; cx.strokeStyle = 'rgba(226,180,42,.75)'; cx.stroke(); cx.clip();
  // поле зрения
  cx.strokeStyle = 'rgba(236,231,218,.25)'; cx.lineWidth = 1; cx.strokeRect(mx - W / 2 * k, my - H / 2 * k, W * k, H * k);
  // точка или значок в мировых координатах; clamp — дальние прижимать к краю
  const at = (wx, wy, sz, clamp) => {
    let dx = (wx - hero.x) * k, dy = (wy - hero.y) * k; const l = Math.hypot(dx, dy), lim = r - sz / 2 - 1;
    if (l > lim) { if (!clamp) return null; dx *= lim / l; dy *= lim / l; }
    return [mx + dx, my + dy];
  };
  const dot = (wx, wy, sz, col, clamp) => {
    const p = at(wx, wy, sz, clamp); if (!p) return;
    cx.fillStyle = col; cx.beginPath(); cx.arc(p[0], p[1], sz / 2, 0, 7); cx.fill();
  };
  const icon = (wx, wy, sz, key, im, col, clamp) => {
    const p = at(wx, wy, sz, clamp); if (!p) return;
    const c = badge(key, im, col);
    if (c) cx.drawImage(c, p[0] - sz / 2, p[1] - sz / 2, sz, sz); else dot(wx, wy, sz / 2, col, clamp);
  };
  for (let i = 0; i < E.length; i += E.length > 160 ? 2 : 1) { const e = E[i]; if (!e.dead && !e.boss && !e.elite && e.type !== 'xbarrel') dot(e.x, e.y, 2.5, 'rgba(220,70,50,.8)'); }
  for (const e of E) if (e.type === 'xbarrel' && !e.dead) icon(e.x, e.y, 11, 'xbarrel', ART.img.prop_xbarrel, '#ff9a2a');
  for (const e of E) if (e.elite && !e.dead) dot(e.x, e.y, 7, '#ff9a3a', true);
  for (const r of RIDES) icon(r.x, r.y, 15, r.kind, r.kind === 'carousel' ? ART.img.prop_horse : ART.img.prop_coaster, r.cd > 0 ? '#8a8272' : '#ffd23a', true);
  for (const q of GENS) if (!q.on) icon(q.x, q.y, 17, 'gen', ART.img.prop_generator, '#ffe27a', true);
  if (MAP().ice) for (const f of FIRES) icon(f.x, f.y, 15, 'fire', ART.img.prop_barrel, '#ffb347', true);
  if (boss && !boss.dead) {
    const p = at(boss.x, boss.y, 13, true);
    dot(boss.x, boss.y, 13, '#ff3322', true); cx.fillStyle = '#1a0806';
    for (const s of [-1, 1]) { cx.beginPath(); cx.arc(p[0] + s * 2.6, p[1] - 1, 1.8, 0, 7); cx.fill(); }
    cx.fillRect(p[0] - 2.5, p[1] + 2.6, 5, 1.4);
  }
  // находки: все, что в радиусе, а из дальних — ближайшая каждого вида, значком у края
  const near = {}, loot = (g, sz) => {
    icon(g.x, g.y, sz, 'p_' + g.kind, PICK_IMG[g.kind], DATA.pickups[g.kind].col, true);
    if (T - (g.born ?? -9) < 1.8) { const p = (T - g.born) * 1.4 % 1, c = at(g.x, g.y, sz, true); cx.strokeStyle = `rgba(255,255,255,${1 - p})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(c[0], c[1], sz / 2 + p * 9, 0, 7); cx.stroke(); }
  };
  for (const g of GEMS) {
    if (!DATA.pickups[g.kind]) continue;
    const d = Math.hypot(g.x - hero.x, g.y - hero.y);
    if (d * k <= r - 9) loot(g, 18); else if (!near[g.kind] || d < near[g.kind].d) near[g.kind] = { g, d };
  }
  for (const n of Object.values(near)) loot(n.g, 15);
  const pul = 19 + Math.sin(t * 6) * 1.5;
  for (const c of CHESTS) icon(c.x, c.y, pul, 'chest', chestIco, '#ffd23a', true);
  if (SUPPLY) icon(SUPPLY.x, SUPPLY.y, pul, 'supply', chestIco, '#5fb8ff', true);
  cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(mx, my, 3, 0, 7); cx.fill();
  cx.restore();
}

// ---------- интерфейс ----------
const ICONS = {};
const ICON_PNG = new Set(['nailer', 'drone', 'hook', 'cryo', 'spring', 'notes', 'leech', 'thermos', 'mace', 'runes', 'sickle', 'bell', 'potion', 'bow', 'staff', 'revolver', 'shkura', 'obereg', 'boots', 'klubok', 'svecha', 'lunny', 'voda', 'chest', 'p_heal', 'p_speed', 'p_rage', 'p_magnet', 'p_bomb', 'gold', 'gem1', 'gem40', 'g_stone', 'g_eye', 'g_instinct', 'g_wisdom', 'g_luck', 'u_slam', 'u_mire', 'u_wolves', 'u_storm', 'u_balagan', 'flamer', 'mines', 'canister', 'scope', 'spikes']);
function ICON(k) {
  if (k === 'evo') k = 'mace';
  if (k === 'heal') k = 'p_heal';
  if (ICON_PNG.has(k)) return 'assets/icons/' + k + '.png';
  if (ICONS[k]) return ICONS[k];
  const [c, x] = U.canvas(96, 96); x.scale(2, 2); x.lineCap = 'round'; x.lineJoin = 'round';
  const OL = '#120e0b', box = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); x.strokeStyle = OL; x.lineWidth = 1.6; x.strokeRect(a, b, w, h); };
  if (k === 'mace' || k === 'evo') { x.strokeStyle = OL; x.lineWidth = 6; x.beginPath(); x.moveTo(12, 42); x.lineTo(30, 16); x.stroke(); x.strokeStyle = '#7a4a2a'; x.lineWidth = 3; x.stroke(); x.save(); x.translate(31, 14); x.rotate(.6); box(-12, -7, 24, 14, k === 'evo' ? '#e0a33a' : '#a39e92'); x.restore(); }
  else if (k === 'runes') { x.translate(24, 24); x.fillStyle = '#b8bcc0'; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i * .314, r = i % 2 ? 13 : 18; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#5a5f63'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); }
  else if (k === 'sickle') { x.strokeStyle = OL; x.lineWidth = 9; x.beginPath(); x.moveTo(8, 38); x.lineTo(24, 12); x.lineTo(40, 38); x.stroke(); x.strokeStyle = '#c4581d'; x.lineWidth = 5; x.stroke(); }
  else if (k === 'bell') { box(8, 18, 10, 12, '#5a5f63'); x.fillStyle = '#8a8f94'; x.beginPath(); x.moveTo(18, 18); x.lineTo(30, 8); x.lineTo(30, 40); x.lineTo(18, 30); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.5; x.stroke(); x.strokeStyle = '#bfe6ff'; x.lineWidth = 2.5; for (let i = 0; i < 2; i++) { x.beginPath(); x.arc(30, 24, 7 + i * 6, -.8, .8); x.stroke(); } }
  else if (k === 'potion') { box(15, 12, 18, 28, '#cfe0d6'); x.fillStyle = '#9dff4a'; x.fillRect(16, 24, 16, 15); box(18, 6, 12, 6, '#5a5f63'); }
  else if (k === 'bow') { x.strokeStyle = OL; x.lineWidth = 5; x.beginPath(); x.moveTo(8, 24); x.lineTo(40, 24); x.stroke(); x.strokeStyle = '#6f7378'; x.lineWidth = 2.5; x.stroke(); x.strokeStyle = OL; x.lineWidth = 4.5; x.beginPath(); x.moveTo(30, 8); x.lineTo(34, 24); x.lineTo(30, 40); x.stroke(); x.strokeStyle = '#9aa0a6'; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#e0c890'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(12, 24); x.lineTo(44, 24); x.stroke(); }
  else if (k === 'staff') { box(10, 14, 12, 26, '#5a5f63'); x.strokeStyle = '#c87a3a'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(9, 17 + i * 5); x.lineTo(23, 17 + i * 5); x.stroke(); } x.strokeStyle = '#9fd8ff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(24, 12); x.lineTo(32, 18); x.lineTo(28, 22); x.lineTo(40, 30); x.stroke(); }
  else if (k === 'shkura') { x.fillStyle = '#9a5a2a'; x.beginPath(); x.moveTo(8, 10); x.lineTo(40, 10); x.lineTo(38, 32); x.lineTo(24, 42); x.lineTo(10, 32); x.closePath(); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#d7c3a0'; for (const [a, b] of [[13, 14], [35, 14], [14, 29], [34, 29], [24, 37]]) { x.beginPath(); x.arc(a, b, 1.6, 0, 7); x.fill(); } }
  else if (k === 'obereg' || k === 'heal') { box(8, 14, 32, 24, '#ece6d6'); box(18, 9, 12, 5, '#8a8f94'); x.fillStyle = '#d0352a'; x.fillRect(21, 18, 6, 16); x.fillRect(16, 23, 16, 6); }
  else if (k === 'boots') { x.fillStyle = '#d9d2c0'; x.beginPath(); x.moveTo(10, 18); x.lineTo(24, 18); x.lineTo(28, 26); x.lineTo(42, 30); x.lineTo(42, 38); x.lineTo(8, 38); x.closePath(); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#c4581d'; x.fillRect(8, 34, 34, 4); x.strokeStyle = '#c4581d'; x.lineWidth = 2; x.beginPath(); x.moveTo(14, 24); x.lineTo(24, 30); x.stroke(); }
  else if (k === 'klubok') { x.strokeStyle = OL; x.lineWidth = 12; x.beginPath(); x.arc(24, 22, 12, Math.PI, 0); x.lineTo(36, 38); x.moveTo(12, 22); x.lineTo(12, 38); x.stroke(); x.strokeStyle = '#d0352a'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#d9d2c0'; x.fillRect(8, 32, 8, 7); x.fillRect(32, 32, 8, 7); }
  else if (k === 'svecha') { x.save(); x.translate(24, 24); x.rotate(-.7); box(-14, -5, 22, 10, '#cfe0d6'); x.fillStyle = '#ff5a3a'; x.fillRect(-13, -4, 12, 8); box(8, -2, 10, 4, '#8a8f94'); box(-20, -7, 6, 14, '#5a5f63'); x.restore(); }
  else if (k === 'lunny') { x.fillStyle = '#5a5f63'; x.beginPath(); x.arc(24, 24, 15, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#9dff4a'; x.beginPath(); x.arc(24, 24, 6, 0, 7); x.fill(); x.strokeStyle = '#9dff4a'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; x.beginPath(); x.moveTo(24 + Math.cos(a) * 17, 24 + Math.sin(a) * 17); x.lineTo(24 + Math.cos(a) * 22, 24 + Math.sin(a) * 22); x.stroke(); } }
  else if (k === 'voda') { x.fillStyle = '#ece6d6'; x.beginPath(); x.arc(20, 24, 13, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#5a5f63'; x.beginPath(); x.arc(20, 24, 4, 0, 7); x.fill(); x.fillStyle = '#ece6d6'; x.fillRect(20, 31, 22, 6); x.strokeRect(20, 31, 22, 6); x.fillStyle = '#5ff5e0'; x.fillRect(30, 32, 6, 4); }
  else if (k === 'gold') { x.fillStyle = '#c9b48a'; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(24 + Math.cos(i * 1.047) * 16, 24 + Math.sin(i * 1.047) * 16); x.closePath(); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.8; x.stroke(); x.fillStyle = '#2a241c'; x.beginPath(); x.arc(24, 24, 6, 0, 7); x.fill(); }
  else if (k === 'p_speed' || k === 'p_rage') { x.save(); x.translate(24, 24); x.rotate(-.7); box(-14, -5, 22, 10, '#cfe0d6'); x.fillStyle = k === 'p_speed' ? '#5fb8ff' : '#ff4a2a'; x.fillRect(-13, -4, 12, 8); box(8, -2, 10, 4, '#8a8f94'); box(-20, -7, 6, 14, '#5a5f63'); x.restore(); }
  else if (k === 'p_heal') { box(8, 14, 32, 24, '#ece6d6'); x.fillStyle = '#d0352a'; x.fillRect(21, 18, 6, 16); x.fillRect(16, 23, 16, 6); }
  else if (k === 'p_magnet') { x.strokeStyle = OL; x.lineWidth = 12; x.beginPath(); x.arc(24, 22, 12, Math.PI, 0); x.lineTo(36, 38); x.moveTo(12, 22); x.lineTo(12, 38); x.stroke(); x.strokeStyle = '#d0352a'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#d9d2c0'; x.fillRect(8, 32, 8, 7); x.fillRect(32, 32, 8, 7); }
  else if (k === 'p_bomb') { x.fillStyle = '#2a2622'; x.beginPath(); x.arc(22, 28, 13, 0, 7); x.fill(); x.strokeStyle = OL; x.lineWidth = 1.6; x.stroke(); x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(17, 23, 4, 0, 7); x.fill(); x.strokeStyle = '#c9b48a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(30, 18); x.quadraticCurveTo(36, 10, 40, 12); x.stroke(); x.fillStyle = '#ffb347'; x.beginPath(); x.arc(40, 11, 3, 0, 7); x.fill(); }
  else if (k === 'chest') { box(6, 12, 36, 28, '#4b5a32'); x.fillStyle = '#8a8f94'; x.fillRect(6, 12, 6, 6); x.fillRect(36, 12, 6, 6); x.fillRect(6, 34, 6, 6); x.fillRect(36, 34, 6, 6); x.fillStyle = '#e8e2d0'; x.fillRect(16, 24, 16, 3); x.fillRect(22.5, 18, 3, 14); }
  return (ICONS[k] = c.toDataURL());
}

function renderSlots() {
  for (const k of Object.keys(W8)) if (evoReady(k) && !readyNotified.has(k)) { readyNotified.add(k); setTimeout(() => banner(DATA.evolutions[k].name + ' готов — вскрой ящик элиты', true), 400); }
  const w = Object.keys(W8).map(k => `<span class="slot${W8[k].evo ? ' evo' : evoReady(k) ? ' ready' : ''}"><img src="${ICON(k)}" alt="${DATA.weapons[k].name}"><i>${W8[k].lvl}</i></span>`).join('');
  const p = Object.keys(PS).map(k => `<span class="slot p"><img src="${ICON(k)}" alt="${DATA.passives[k].name}"><i>${PS[k]}</i></span>`).join('');
  $('slots').innerHTML = w + (p ? '<span class="sep"></span>' + p : '');
}

let hudT = 0;
function hud() {
  $('xpf').style.width = (hero.xp / hero.next * 100) + '%';
  $('lvl').textContent = hero.lvl; $('time').textContent = U.fmt(T); $('kills').textContent = kills; $('gold').textContent = gold;
  const k = hero.ultT / hero.ultCd;
  $('ultf').style.width = (1 - k) * 100 + '%';
  $('ult').classList.toggle('ready', k === 0);
}

function banner(text, small) {
  const b = $('banner'); b.textContent = text; b.className = ''; void b.offsetWidth; b.className = small ? 'on small' : 'on';
}

const show = id => $(id).classList.add('on'), hide = id => $(id).classList.remove('on');

let winT = 0, quitting = false, runWon = false; // победа остаётся победой, даже если после неё нажали «Продолжить»
function gameOver(quit) {
  quitting = !!quit; S = 'over'; bank(); recordRun(); const nb = T > best;
  if (nb) { best = T; SAVE.commit({ best }); }
  const hd = DATA.heroes[sel], fem = hd.fem;
  $('overT').textContent = nb ? 'Новый рекорд' : (fem ? 'Её дожали' : 'Его дожали');
  $('overStats').innerHTML = stats();
  $('overBoard').style.display = BOARD.url ? '' : 'none';
  $('overBoard').textContent = DAILY ? 'Таблица дня' : 'Таблица карты';
  $('overCt').innerHTML = ctMsgs.map(m => `<div>${m}</div>`).join(''); $('overCt').style.display = ctMsgs.length ? '' : 'none';
  show('over');
}
function victory() {
  if (S !== 'play') return; S = 'win'; runWon = true; bank();
  if (curLv() === 2) achieve('nightmare');
  if (mapSel === 'port' && !feat.froze) achieve('hot');
  let unl = '';
  if (DAILY) { /* карты открывает только обычный забег */ }
  else if (mapSel === 'suburb' && !UNLOCK.swamp) { UNLOCK.swamp = true; unl = 'Открыта новая карта: Кислотные топи'; SAVE.commit({ unlock: UNLOCK }); }
  if (mapSel === 'night' && !DAILY && !UNLOCK.park) { UNLOCK.park = true; unl = 'Открыта новая карта: Заброшенный луна-парк'; SAVE.commit({ unlock: UNLOCK }); }
  if (mapSel === 'port' && !UNLOCK.night) { UNLOCK.night = true; unl = 'Открыта новая карта: Блэкаут'; SAVE.commit({ unlock: UNLOCK }); }
  if (mapSel === 'metro' && !UNLOCK.port) { UNLOCK.port = true; unl = 'Открыта новая карта: Мёрзлый порт'; SAVE.commit({ unlock: UNLOCK }); }
  if (mapSel === 'factory' && !UNLOCK.metro) { UNLOCK.metro = true; unl = 'Открыта новая карта: Тёмная подземка'; SAVE.commit({ unlock: UNLOCK }); }
  if (mapSel === 'swamp' && !UNLOCK.factory) { UNLOCK.factory = true; unl = 'Открыта новая карта: Мёртвый завод'; SAVE.commit({ unlock: UNLOCK }); }
  if (!DAILY) {
    const lv = curLv(), next = Math.min(2, lv + 1), st = JSON.parse(JSON.stringify(SAVE.data.stats || {}));
    if (next > lv && ((st.hard || {})[mapSel] || 0) < next) {
      st.hard = { ...(st.hard || {}), [mapSel]: next }; SAVE.commit({ stats: st });
      if (!unl) unl = 'Открыта сложность: ' + DATA.levels[next].name;
    }
  }
  $('winUnlock').textContent = unl; $('winUnlock').style.display = unl ? '' : 'none';
  $('winTitle').textContent = MAP().bossName + (mapSel === 'swamp' ? ' повержена' : ' повержен');
  $('winSub').textContent = mapSel === 'suburb' ? 'Пригород затих. Ненадолго.' : mapSel === 'swamp' ? 'Топи успокоились. Завод тебя заждался.' : mapSel === 'factory' ? 'Завод встал. Внизу, в подземке, что-то гудит.' : mapSel === 'park' ? 'Аттракционы встали. Пока никто не дёрнул рубильник.' : mapSel === 'night' ? 'Свет вернулся. Надолго ли.' : mapSel === 'port' ? 'Порт оттаял. Хотя бы на сегодня.' : 'Последний состав ушёл. Пока что.'; $('winStats').innerHTML = stats(); show('win'); }
function stats() { return [['Время', U.fmt(T)], ['Повержено', kills], ['Уровень', hero.lvl], ['Гайки в копилку', '+' + gold]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join(''); }

// ---------- выбор героя ----------
const pvC = $('pv'), pvX = pvC.getContext('2d');
function fakeHero(id, sc) { return { id, face: 1, step: 0, moving: false, inv: 0, sqx: sc, sqy: sc, swinging: false }; }
// портрет героя с учётом надетого костюма
const portrait = id => {
  const on = COS().on['skin_' + id], c = DATA.cosmetics.find(q => q.id === on && q.hero === id);
  return 'assets/portraits/' + id + (c ? '_' + c.id : '') + '.jpg';
};
function refreshPortraits() {
  for (const b of $('roster').children) b.querySelector('img').src = portrait(b.dataset.id);
  $('hPort').src = portrait(sel);
}
function buildSelect() {
  $('roster').innerHTML = Object.keys(DATA.heroes).map(id => `<button class="tile" data-id="${id}" aria-label="${DATA.heroes[id].name}"><img src="${portrait(id)}" alt=""><span>${DATA.heroes[id].name}</span></button>`).join('');
  drawPortraits(); ART.onSheet = drawPortraits; renderMaps();
  pickHero(sel);
}
function drawPortraits() {
  return;
  for (const b of $('roster').children) {
    const c = b.querySelector('canvas'), x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    ART.drawHero(x, fakeHero(b.dataset.id, 5.2 * 64 / ART.SIZE[b.dataset.id]), 112, 312, 0);
  }
}
// локации — одна строка со стрелками (на телефоне можно смахнуть)
const MAPIDS = Object.keys(DATA.maps);
let mapView = null;   // что сейчас показано: закрытую карту можно посмотреть, но не выбрать
function renderMaps() {
  if (mapView === null || UNLOCK[mapView]) mapView = mapSel;
  const m = DATA.maps[mapView], open = UNLOCK[mapView], i = MAPIDS.indexOf(mapView);
  const arrow = (d, label, path) => `<button class="marr" data-d="${d}" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button>`;
  $('maps').innerHTML = arrow(-1, 'Назад', 'M15 5 8 12l7 7') +
    `<div class="mapc${open ? ' on' : ' locked'}"><div><b>${open ? '' : '<svg class="lk" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>'}<span>${m.name}</span></b><small>${open ? levelText(mapView) : m.unlock}</small></div></div>` +
    arrow(1, 'Вперёд', 'M9 5l7 7-7 7');
  $('go').disabled = !open;
  $('goSub').textContent = open ? MAP().name + ' · ' + mapHint(mapSel) : 'Эта карта пока закрыта';
}
function levelText(id) {
  const max = openLv(id), lv = Math.min(SAVE.data.diff || 0, max);
  return max ? `Сложность: ${DATA.levels[lv].name} ⇄` : 'Обычная · победа откроет «Жёсткую»';
}
function turnMap(d) {
  mapView = MAPIDS[(MAPIDS.indexOf(mapView) + d + MAPIDS.length) % MAPIDS.length];
  if (UNLOCK[mapView]) { mapSel = mapView; SAVE.commit({ map: mapSel }); }
  SFX.init(); SFX.ui(); renderMaps();
}
$('maps').addEventListener('click', e => {
  const b = e.target.closest('.marr'); if (b) return turnMap(+b.dataset.d);
  const max = openLv(mapSel); if (!e.target.closest('.mapc.on') || !max) return;
  SAVE.commit({ diff: (Math.min(SAVE.data.diff || 0, max) + 1) % (max + 1) }); SFX.init(); SFX.ui(); renderMaps();
});
let swipeX = null;
$('maps').addEventListener('pointerdown', e => { swipeX = e.clientX; });
$('maps').addEventListener('pointerup', e => { if (swipeX !== null && Math.abs(e.clientX - swipeX) > 40) turnMap(e.clientX < swipeX ? 1 : -1); swipeX = null; });
function fillInfo(id) {
  const d = DATA.heroes[id], w = DATA.weapons[d.weapon];
  $('hLore').textContent = d.lore;
  const hr = ((SAVE.data.stats || {}).hero || {})[id]; $('hRec').textContent = hr && hr.runs ? `Рекорд ${U.fmt(hr.best || 0)} · вылазок ${hr.runs}${hr.wins ? ' · боссов ' + hr.wins : ''}` : '\u00a0';
  $('hRec').style.visibility = hr && hr.runs ? '' : 'hidden';
  $('hStats').innerHTML = [['Здоровье', d.hp, 150], ['Скорость', d.spd, 190]].map(([n, v, m]) => `<div><span>${n}</span><em>${v}</em><i><b style="width:${v / m * 100}%"></b></i></div>`).join('');
  $('hKit').innerHTML = [
    ['Оружие', w ? w.name : 'Случайное', w ? w.base : 'Каждый забег — новое оружие', w ? d.weapon : 'gold'],
    ['Талант', d.giftName, d.giftDesc, 'g_' + d.gift],
    ['Ульта', d.ultName, d.ultDesc, 'u_' + d.ult],
  ].map(([k, n, ds, ic]) => `<div class="kit"><img src="${ICON(ic)}" alt=""><div><small>${k}</small><b>${n}</b><p>${ds}</p></div></div>`).join('');
}
function pickHero(id) {
  sel = id; SAVE.commit({ hero: id });
  const d = DATA.heroes[id], w = DATA.weapons[d.weapon];
  for (const b of $('roster').children) b.classList.toggle('on', b.dataset.id === id);
  $('hPort').src = portrait(id);
  $('hName').textContent = d.name; $('hTitle').textContent = d.title + ' · ' + d.role;
  fillInfo(id);
  requestAnimationFrame(fitInfo);
}
// карточка героя: если текст не влезает — прячем историю, потом уменьшаем шрифт, потом прячем описания.
// Режим один на всех героев (по самому длинному тексту), чтобы при переключении карточка не дёргалась.
function fitInfo() {
  const el = document.querySelector('.hinfo'); if (!el || !el.clientHeight) return;
  const steps = ['t1', 'tc', 't2']; let need = 0, tall = 0;
  el.style.minHeight = '';
  for (const id in DATA.heroes) {
    fillInfo(id); el.classList.remove(...steps); steps.slice(0, need).forEach(c => el.classList.add(c));
    while (need < steps.length && el.scrollHeight > el.clientHeight + 1) el.classList.add(steps[need++]);
    tall = Math.max(tall, el.offsetHeight);
  }
  // на компьютере меню центрируется по высоте: карточка должна быть одной высоты у всех героев
  if (matchMedia('(min-width:900px)').matches) el.style.minHeight = tall + 'px';
  fillInfo(sel);
}
addEventListener('resize', () => setTimeout(fitInfo, 50)); if (document.fonts) document.fonts.ready.then(fitInfo);
$('roster').addEventListener('click', e => { const b = e.target.closest('.tile'); if (b) { pickHero(b.dataset.id); SFX.init(); SFX.ui(); } });
function drawPreview(t) {
  const r = pvC.getBoundingClientRect(); if (!r.width) return;
  const d = Math.min(3, devicePixelRatio || 1);
  if (pvC.width !== Math.round(r.width * d)) { pvC.width = Math.round(r.width * d); pvC.height = Math.round(r.height * d); }
  const w = pvC.width / d, h = pvC.height / d;
  pvX.setTransform(d, 0, 0, d, 0, 0); pvX.clearRect(0, 0, w, h);
  
  pvX.fillStyle = 'rgba(0,0,0,.45)'; pvX.beginPath(); pvX.ellipse(w / 2, h * .9, w * .3, w * .06, 0, 0, 7); pvX.fill();
  const fh = fakeHero(sel, Math.min(h * .78 / (ART.SIZE[sel] * .9), w * 1.35 / ART.SIZE[sel])); fh.step = t * 2;
  ART.drawHero(pvX, fh, w / 2, h * .9, t);
}

function start() {
  recordRun(); runLv = pickedLv(); SFX.init(); reset(); TUT = !SAVE.data.tut && !(SAVE.data.stats || {}).runs ? { i: 0, time: 0, walked: 0 } : null; runRec = false; runNo = ((SAVE.data.stats || {}).runs || 0) + 1; runId = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); BOARD.begin(runId); runWon = false; winT = 0; runBoss = 0; ctMsgs = []; renderSlots(); S = 'play';
  ['menu', 'over', 'win', 'pause', 'up', 'chest'].forEach(hide);
  $('bossbar').classList.remove('on');
  for (let i = 0; i < 26; i++) FLIES.push({ x: U.rand(-W, W), y: U.rand(-H, H), vx: U.rand(-12, 12), vy: U.rand(-12, 12), ph: Math.random() * 6 });
  banner(MAP().name);
  $('ult').querySelector('p').innerHTML = `<img src="${ICON('u_' + DATA.heroes[sel].ult)}" alt="">${DATA.heroes[sel].ultName}`;
}
function dailyPlan() {
  const d = new Date(), date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let h = 2166136261; for (const ch of date) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const pick = (a, shift) => a[(h >>> shift) % a.length];
  return { date, hero: pick(Object.keys(DATA.heroes), 3), map: pick(Object.keys(DATA.maps).filter(m => date >= (DATA.maps[m].dailyFrom || '')), 11), rule: pick(DATA.daily, 19) };
}
const dailyBest = date => SAVE.data.daily && SAVE.data.daily.date === date ? SAVE.data.daily.best : 0;
function renderDaily() {
  const p = dailyPlan(), b = dailyBest(p.date);
  $('dailyName').textContent = 'Забег дня: ' + p.rule.name;
  $('dailySub').textContent = DATA.heroes[p.hero].name + ' · ' + DATA.maps[p.map].name;
  $('dailyBad').textContent = '− ' + p.rule.bad;
  $('dailyGood').textContent = '+ ' + p.rule.good;
  $('dailyBest').textContent = b ? 'Сегодня: ' + b : '';
}
// поделиться результатом
const SITE = 'https://yatarasov724.github.io/nutcase/';
async function share() {
  const en = I18N.lang === 'en', tr = v => I18N.tr(v);
  const who = `${tr(DATA.heroes[sel].name)}, ${tr(MAP().name)}`, daily = DAILY ? tr(DAILY.rule.name) : '';
  // ссылка идёт внутри текста: если передать её отдельно, многие приложения берут только её
  const msg = (en ? [`My Nutcase run: ${kills} mutants down in ${U.fmt(T)}. Can you beat that?`, daily ? `Daily run “${daily}” · ${who}` : who]
    : [`Мой забег в Nutcase: повержено мутантов — ${kills} за ${U.fmt(T)}. Побьёшь?`, daily ? `Забег дня «${daily}» · ${who}` : who]).concat(SITE).join('\n');
  if (navigator.share) {
    try { await navigator.share({ text: msg }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(msg); return 'Скопировано. Вставь в любой чат'; }
  catch (e) { return SITE.replace('https://', ''); }
}
for (const b of document.querySelectorAll('.share')) b.onclick = async () => {
  const said = await share(); if (!said) return;
  b.textContent = said; setTimeout(() => b.textContent = 'Поделиться результатом', 2500);
};

// таблица дня
let boardFrom = 'menu', boardTab = 'day', boardMapId = 'suburb', boardLv = 0, boardReq = 0;
function fillRows(r) {
  const list = $('boardList'); list.textContent = '';
  r.top.forEach((row, i) => {
    const li = document.createElement('li'); if (row.me) li.className = 'me';
    for (const [tag, text] of [['span', i + 1], ['span', row.nick], ['em', U.fmt(row.time)], ['b', row.kills]]) { const el = document.createElement(tag); el.textContent = text; li.appendChild(el); }
    const title = TITLES.find(t => t.id === row.title), hero = DATA.heroes[row.hero];
    if (title || hero) {
      const h = document.createElement('small');
      for (const [tag, text] of [['i', title?.name], ['span', hero?.name]]) if (text) { if (h.firstChild) h.append(' · '); const el = document.createElement(tag); el.textContent = text; h.appendChild(el); }
      li.children[1].appendChild(h);
    }
    const parts = String(row.build || '').split('|').map(p => p.split(',').filter(Boolean).map(x => x.split(':')));
    if (parts.some(p => p.length)) {
      const box = document.createElement('div'); box.className = 'build';
      parts.forEach((p, n) => {
        const line = document.createElement('p');
        for (const [k, v] of p) {
          const d = (n ? DATA.passives : DATA.weapons)[k]; if (!d) continue;
          const evo = v.endsWith('*'), c = document.createElement('span'), img = document.createElement('img'), cap = document.createElement('u');
          img.src = ICON(k); img.alt = ''; cap.textContent = (evo ? DATA.evolutions[k].name : d.name);
          const lv = document.createElement('u'); lv.textContent = evo ? '★' : parseInt(v); c.append(img, cap, lv); if (evo) c.className = 'evo'; line.appendChild(c);
        }
        box.appendChild(line);
      });
      li.appendChild(box); li.classList.add('has'); li.onclick = () => { li.classList.toggle('open'); SFX.ui(); };
    }
    list.appendChild(li);
  });
}
function fillBoard(r) {
  fillRows(r);
  // без результата ник один в таблицу не попадает — говорим, что сделать
  const day = boardTab === 'day', mine = day ? dailyBest(dailyPlan().date) : BOARD.mine(mapKey(boardMapId, boardLv));
  if (r.refused) { $('boardMsg').textContent = r.refused === 'score' ? 'Этот результат не прошёл проверку и в таблицу не засчитан' : 'Старый рекорд в таблицу не засчитан. Сыграй ещё забег при связи'; return; }
  $('boardMsg').textContent = !mine ? (day ? (SAVE.data.nick ? 'Ник сохранён. Сыграй забег дня, и твой результат появится здесь' : 'Впиши ник и сыграй забег дня, чтобы попасть в таблицу')
      : (SAVE.data.nick ? 'Сыграй на этой карте, и твой результат появится здесь' : 'Впиши ник и сыграй на этой карте, чтобы попасть в таблицу'))
    : !SAVE.data.nick ? 'Впиши ник, и твой результат появится в таблице' : r.rank > 20 ? `Твоё место: ${r.rank} из ${r.total}` : '';
}
async function showBoard() {
  const p = dailyPlan(), day = boardTab === 'day', req = ++boardReq;
  for (const b of $('boardTabs').children) b.classList.toggle('on', b.dataset.t === boardTab);
  $('boardMap').style.display = day ? 'none' : ''; $('boardPrev').style.display = day ? '' : 'none';
  $('boardRule').textContent = day ? p.rule.name : 'Мутанты за один обычный забег, лучший результат за всё время';
  $('boardMapName').textContent = DATA.maps[boardMapId].name;
  $('boardLvl').style.display = day ? 'none' : '';
  $('boardLvl').innerHTML = DATA.levels.map((l, i) => `<button data-l="${i}"${i === boardLv ? ' class="on"' : ''}>${l.name}</button>`).join('');
  $('nick').value = SAVE.data.nick || '';
  renderTitles();
  $('boardList').textContent = ''; $('boardMsg').textContent = 'Загружаю…';
  $('prevTop').textContent = $('prevMe').textContent = '';
  if (day) showYesterday();
  try { const r = await (day ? BOARD.load(p.date) : BOARD.map(mapKey(boardMapId, boardLv))); if (req === boardReq) fillBoard(r); }
  catch (e) { if (req === boardReq) $('boardMsg').textContent = e.message === 'nick' ? 'Этот ник не подходит, придумай другой' : 'Таблица не отвечает. Твой рекорд сохранён, отправим позже'; }
}
$('boardLvl').onclick = e => { const b = e.target.closest('button'); if (b) { boardLv = +b.dataset.l; SFX.ui(); showBoard(); } };
$('titleSel').onchange = e => { SAVE.commit({ title: e.target.value }); SFX.ui(); showBoard(); };
$('boardTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; boardTab = b.dataset.t; SFX.ui(); showBoard(); };
$('boardMap').onclick = e => { const b = e.target.closest('.marr'); if (!b) return; boardMapId = MAPIDS[(MAPIDS.indexOf(boardMapId) + +b.dataset.d + MAPIDS.length) % MAPIDS.length]; SFX.ui(); showBoard(); };
async function showYesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1);
  const date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  try {
    const r = await BOARD.top(date); if (!r.top.length) return;
    $('prevTop').textContent = `Вчера первое место: ${r.top[0].nick}, мутантов: ${r.top[0].kills}`;
    if (r.rank) $('prevMe').textContent = `Вчера твоё место: ${r.rank} из ${r.total}`;
  } catch (e) { /* без вчерашнего дня таблица всё равно полезна */ }
}
const openBoard = (from, tab) => { boardFrom = from; boardTab = tab; boardMapId = mapSel; boardLv = from === 'menu' ? pickedLv() : curLv(); hide(from); show('board'); showBoard(); };
$('boardBtn').onclick = () => openBoard('menu', 'day'); $('overBoard').onclick = () => openBoard('over', DAILY ? 'day' : 'map');
$('boardBack').onclick = () => { hide('board'); show(boardFrom); };
$('nickForm').onsubmit = e => {
  e.preventDefault();
  const n = $('nick').value.trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N} _.-]{2,16}$/u.test(n)) { $('boardMsg').textContent = 'Ник: от 2 до 16 букв и цифр'; return; }
  SAVE.commit({ nick: n }); $('nick').blur(); showBoard();
};
if (!BOARD.url) { $('boardBtn').style.display = 'none'; }
function startDaily() {
  if (!keep) keep = { sel, mapSel };
  DAILY = dailyPlan(); sel = DAILY.hero; mapSel = DAILY.map; start();
  banner('Забег дня: ' + DAILY.rule.name);
}
function endDaily() { if (keep) { sel = keep.sel; mapSel = keep.mapSel; keep = null; } DAILY = null; }
function togglePause() { if (S === 'play') { S = 'pause'; show('pause'); } else if (S === 'pause') { S = 'play'; hide('pause'); } }

$('go').onclick = () => { endDaily(); start(); };
$('dailyBtn').onclick = startDaily;
const toMenu = () => { const fresh = !runRec; recordRun(); if (fresh && ctMsgs.length) setTimeout(() => toast(ctMsgs.join(' · ')), 300); ['over', 'win', 'pause', 'board'].forEach(hide); S = 'menu'; endDaily(); $('bossbar').classList.remove('on'); show('menu'); updNuts(); renderMaps(); pickHero(sel); renderDaily(); };
const COST = (m, l) => Math.round(m.base * Math.pow(m.k, l) / 10) * 10;
function updNuts() {
  $('nutsMenu').textContent = NUTS; $('nutsShop').textContent = NUTS;
  const n = DATA.meta.filter(m => ML(m.id) < m.max && NUTS >= COST(m, ML(m.id))).length;
  $('shopBtn').classList.toggle('has', n > 0); $('shopBadge').textContent = n;
}
function toast(t) { const b = $('banner'); b.textContent = t; b.className = ''; void b.offsetWidth; b.className = 'on small'; }

// ---------- контракты ----------
let runBoss = 0, ctMsgs = [];
function ctState() {
  let c = SAVE.data.contracts;
  if (!c || !c.list) c = { seq: 1, lvl: {}, list: [] };
  c = JSON.parse(JSON.stringify(c));
  while (c.list.length < 3) c.list.push(ctNew(c));
  return c;
}
function ctNew(c) {
  const used = c.list.map(x => x.t), pool = DATA.contracts.filter(d => !used.includes(d.t) && !(d.t === 'boss' && !used.length && false));
  const d = U.pick(pool.length ? pool : DATA.contracts), i = Math.min(c.lvl[d.t] || 0, d.steps.length - 1);
  const o = { t: d.t, n: d.steps[i], reward: d.reward[i] };
  if (d.t === 'hero') o.h = U.pick(Object.keys(DATA.heroes));
  return o;
}
const ctText = o => { const d = DATA.contracts.find(x => x.t === o.t); return d.text(o.n, o.h ? DATA.heroes[o.h].name : ''); };
function ctCheck() {
  const c = ctState(), evos = Object.values(W8).filter(w => w.evo).length, done = [];
  c.list = c.list.map(o => {
    const ok = o.t === 'kills' ? kills >= o.n : o.t === 'time' ? T >= o.n : o.t === 'lvl' ? hero.lvl >= o.n : o.t === 'evo' ? evos >= o.n : o.t === 'boss' ? runBoss >= 1 : o.t === 'hero' ? sel === o.h && T >= o.n : false;
    if (!ok) return o;
    done.push(o); c.lvl[o.t] = (c.lvl[o.t] || 0) + 1; return null;
  }).filter(Boolean);
  if (!done.length) return [];
  const sum = done.reduce((a, o) => a + o.reward, 0);
  while (c.list.length < 3) c.list.push(ctNew(c));
  c.seq++; NUTS += sum;
  SAVE.commit({ contracts: c, nuts: NUTS, earned: (SAVE.data.earned || 0) + sum });
  return done.map(o => `Контракт выполнен: ${ctText(o)} — +${o.reward} гаек`);
}
function renderContracts() {
  const c = ctState(); if (!SAVE.data.contracts) SAVE.commit({ contracts: c });
  $('ctList').innerHTML = c.list.map(o => `<div class="ctRow"><span>${ctText(o)}</span><b><img src="${ICON('gold')}" alt="">${o.reward}</b></div>`).join('');
}

// ---------- достижения ----------
let feat = {}; // что случилось за этот забег: по этому видно, заслужено ли
const hasAch = id => !!((SAVE.data.stats || {}).ach || {})[id];
// отметка и гайки пишутся сразу, в момент события: выход из забега их не отнимет
function achieve(id) {
  if (hasAch(id)) return;
  const a = DATA.achievements.find(q => q.id === id), st = SAVE.data.stats || {};
  NUTS += a.reward;
  SAVE.commit({ stats: { ...st, ach: { ...st.ach, [id]: 1 } }, nuts: NUTS, earned: (SAVE.data.earned || 0) + a.reward });
  updNuts(); achToast(a);
}
// своя плашка поверх всего: общий баннер перебивают, а экраны конца забега его закрывают
const toasts = [];
function achToast(a) {
  toasts.push(a);
  if (toasts.length > 1) return;
  const next = () => {
    const el = $('toast'), q = toasts[0];
    el.innerHTML = `<b>Достижение: ${q.name}</b><span>+${q.reward} гаек</span>`;
    el.className = 'on'; SFX.chest();
    setTimeout(() => { el.className = ''; setTimeout(() => { toasts.shift(); if (toasts.length) next(); }, 250); }, 3000);
  };
  next();
}
function renderAch() {
  const list = DATA.achievements;
  $('achCount').textContent = 'Получено: ' + list.filter(a => hasAch(a.id)).length + ' из ' + list.length;
  $('achList').innerHTML = list.map(a => `<div class="ctRow${hasAch(a.id) ? ' got' : ''}"><div><span>${a.name}</span><small>${a.how}</small></div><b>${hasAch(a.id) ? '✓' : `<img src="${ICON('gold')}" alt="">${a.reward}`}</b></div>`).join('');
}

// ---------- статистика ----------
let runRec = true;
// ---------- звания ----------
const earned = () => TITLES.filter(t => t.has(SAVE.data.stats || {}, SAVE.data.unlock || {}));
// выбранное звание, а пока не выбирали — самое почётное из заработанных
function myTitle() {
  const have = earned(), pick = SAVE.data.title;
  return pick === 'none' ? '' : have.some(t => t.id === pick) ? pick : have.length ? have[have.length - 1].id : '';
}
window.myTitle = myTitle;
function renderTitles() {
  const have = earned(), cur = myTitle(), sel_ = $('titleSel');
  sel_.textContent = '';
  for (const [id, name] of [['none', 'Без звания'], ...have.map(t => [t.id, t.name])]) { const o = document.createElement('option'); o.value = id; o.textContent = name; sel_.appendChild(o); }
  sel_.value = cur || 'none';
  const left = TITLES.filter(t => !have.includes(t));
  $('titleMore').style.display = left.length ? '' : 'none';
  $('titleLeft').innerHTML = left.map(t => `<p><b>${t.name}</b> <span>${t.how}</span></p>`).join('');
}
// сборка забега строкой: «оружие|предметы»
const listOf = (o, f) => Object.entries(o).map(([k, v]) => k + ':' + f(v)).join(',');
const buildNow = () => listOf(W8, w => w.lvl + (w.evo ? '*' : '')) + '|' + listOf(PS, l => l);

// статистика забега без ника и номера игрока: только что происходило
let runId = '', runNo = 1;
function sendRun(ending) {
  if (!runId || !hero) return;
  BOARD.run({ id: runId, map: mapKey(mapSel, curLv()), hero: sel, daily: !!DAILY, n: runNo, touch: matchMedia('(pointer: coarse)').matches,
    time: Math.floor(T), kills, lvl: hero.lvl, ending,
    weapons: listOf(W8, w => w.lvl + (w.evo ? '*' : '')), passives: listOf(PS, l => l) });
}
function recordRun() {
  if (runRec || !hero) return; runRec = true;
  sendRun(runWon ? 'win' : S === 'over' ? (quitting ? 'quit' : 'death') : 'quit');
  ctMsgs = ctCheck(); if (ctMsgs.length) updNuts();
  const st = JSON.parse(JSON.stringify(SAVE.data.stats || {}));
  const had = earned().map(t => t.id);
  const add = (k, v) => st[k] = (st[k] || 0) + v, mx = (o, k, v) => { o[k] = Math.max(o[k] || 0, v); };
  add('runs', 1); add('kills', kills); add('time', Math.floor(T)); add('evos', Object.values(W8).filter(w => w.evo).length);
  mx(st, 'bestTime', Math.floor(T)); mx(st, 'bestKills', kills); mx(st, 'bestLvl', hero.lvl); mx(st, 'bestGold', gold);
  st.hero = st.hero || {}; const hs = st.hero[sel] = st.hero[sel] || {}; hs.runs = (hs.runs || 0) + 1; mx(hs, 'best', Math.floor(T)); hs.kills = (hs.kills || 0) + kills;
  st.mapBest = st.mapBest || {}; mx(st.mapBest, mapSel, Math.floor(T));
  if (runWon) st.wins = { ...(st.wins || {}), [mapSel]: ((st.wins || {})[mapSel] || 0) + 1 };
  SAVE.commit({ stats: st });
  for (const t of earned()) if (!had.includes(t.id)) ctMsgs.push('Новое звание: ' + t.name);
  const mk = mapKey(mapSel, curLv());
  if (!DAILY && kills > 0 && (kills > (BOARD.mine(mk)?.kills || 0) || BOARD.mine(mk)?.refused)) {
    const maps = { ...(SAVE.data.maps || {}) };
    maps[mk] = { kills, time: Math.floor(T), hero: sel, build: buildNow(), run: runId };
    SAVE.commit({ maps });
    if (BOARD.url && SAVE.data.nick) BOARD.map(mk).catch(() => {});
  }
  if (DAILY && (kills >= dailyBest(DAILY.date) || SAVE.data.daily?.refused)) {
    SAVE.commit({ daily: { date: DAILY.date, best: kills, time: Math.floor(T), build: buildNow(), run: runId } });
    if (BOARD.url && SAVE.data.nick) BOARD.load(DAILY.date).catch(() => {});
  }
}
function recordBoss() {
  runBoss++;
  const st = JSON.parse(JSON.stringify(SAVE.data.stats || {}));
  st.bosses = (st.bosses || 0) + 1; st.mapWins = st.mapWins || {}; st.mapWins[mapSel] = (st.mapWins[mapSel] || 0) + 1;
  st.hero = st.hero || {}; const hs = st.hero[sel] = st.hero[sel] || {}; hs.wins = (hs.wins || 0) + 1;
  SAVE.commit({ stats: st });
}
function renderStats() {
  const st = SAVE.data.stats || {};
  $('statTot').innerHTML = [['Вылазок', st.runs || 0], ['Боссов повержено', st.bosses || 0], ['Мутантов', U.fmtN ? U.fmtN(st.kills || 0) : (st.kills || 0)], ['Время в бою', hm(st.time || 0)],
    ['Лучшее время', U.fmt(st.bestTime || 0)], ['Больше всего за вылазку', st.bestKills || 0], ['Лучший уровень', st.bestLvl || 0], ['Суперорудий собрано', st.evos || 0],
    ['Гаек заработано', SAVE.data.earned || 0], ['Гаек в копилке', NUTS]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  const hs = st.hero || {};
  $('statHero').innerHTML = '<div class="srow hd"><span></span><em>вылазок</em><em>боссов</em><em>рекорд</em></div>' + Object.keys(DATA.heroes).map(id => { const h = hs[id] || {}; return `<div class="srow"><b>${DATA.heroes[id].name}</b><em>${h.runs || 0}</em><em>${h.wins || 0}</em><em>${h.best ? U.fmt(h.best) : '—'}</em></div>`; }).join('');
  const mb = st.mapBest || {}, mw = st.mapWins || {};
  $('statMap').innerHTML = '<div class="srow hd"><span></span><em></em><em>боссов</em><em>рекорд</em></div>' + Object.keys(DATA.maps).map(id => `<div class="srow"><b>${DATA.maps[id].name}</b><em></em><em>${UNLOCK[id] ? mw[id] || 0 : '—'}</em><em>${mb[id] ? U.fmt(mb[id]) : '—'}</em></div>`).join('');
}
const hm = s => s >= 3600 ? Math.floor(s / 3600) + ' ч ' + Math.floor(s % 3600 / 60) + ' мин' : Math.floor(s / 60) + ' мин';
let shopTab = 'up';
const price = c => `<img src="${ICON('gold')}" alt="">${c}`;
const buyBtn = (attr, c) => `<button class="btn2 buy" ${attr} ${NUTS < c ? 'data-poor="1"' : ''}>${price(c)}</button>`;
function masteryHTML() {
  return Object.keys(DATA.heroes).sort((a, b) => (b === sel) - (a === sel)).map(id => {
    const have = rank(id);
    return `<section class="mhero"><div class="shead"><img src="${portrait(id)}" alt="" onerror="this.remove()"><span>${DATA.heroes[id].name}</span></div><div class="mrow">` + DATA.mastery[id].map(([name, desc], i) =>
      `<div class="shopRow plain${i > have ? ' off' : ''}"><div><b>${name}</b><p>${desc}</p></div>` +
      (i < have ? '<em>Куплено</em>' : i === have ? buyBtn(`data-ms="${id}"`, DATA.masteryCost[i]) : '<em>После предыдущей</em>') + '</div>').join('') + '</div></section>';
  }).join('');
}
// кого и в чём сейчас разглядываем; это только примерка, сохраняется по кнопке
let lookHero = null, lookAlt = false;
const skinOf = h => DATA.cosmetics.find(c => c.hero === h);
const wears = h => COS().on['skin_' + h] === skinOf(h).id;
function pickLook(h) { lookHero = h; lookAlt = wears(h); }
function cosmeticsHTML() {
  const { own, on } = COS();
  if (!lookHero) pickLook(sel);
  for (const c of DATA.cosmetics.filter(q => q.hero)) { ART.skin = c; ART.skinned(c.hero); new Image().src = `assets/portraits/${c.hero}_${c.id}.jpg`; }
  applyStyle();
  const skin = skinOf(lookHero), worn = wears(lookHero);
  const tiles = Object.keys(DATA.heroes).map(h => `<button class="lhero${h === lookHero ? ' on' : ''}" data-look="${h}"><img src="${portrait(h)}" alt=""><span>${DATA.heroes[h].name}</span></button>`).join('');
  const sw = [[0, 'Стандартный'], [1, skin.name]].map(([v, n]) => `<button class="${!!v === lookAlt ? 'on' : ''}" data-alt="${v}">${n}</button>`).join('');
  const act = lookAlt && !own[skin.id] ? buyBtn(`data-cos="${skin.id}"`, skin.cost).replace('>', '><span>Купить за</span>')
    : lookAlt === worn ? '<button class="btn2" disabled>Надет</button>'
    : `<button class="btn2 buy" data-cos="${lookAlt ? skin.id : 'std'}">${lookAlt ? 'Надеть' : 'Надеть стандартный'}</button>`;
  const stage = `<div class="look"><div class="lrow">${tiles}</div><div class="lsw">${sw}</div>` +
    `<div class="lstage"><img src="assets/portraits/${lookHero}${lookAlt ? '_' + skin.id : ''}.jpg" alt=""><canvas data-prev="look"></canvas></div>` +
    `<p>${lookAlt ? skin.desc : 'Обычный вид героя'}</p>${act}</div>`;
  const card = c => `<div class="ccard${on[c.slot] === c.id ? ' worn' : ''}"><canvas data-prev="${c.id}"></canvas><b>${c.name}</b><p>${c.desc}</p>` +
    (!own[c.id] ? buyBtn(`data-cos="${c.id}"`, c.cost) : `<button class="btn2 buy" data-cos="${c.id}">${on[c.slot] === c.id ? 'Снять' : 'Надеть'}</button>`) + '</div>';
  const group = (title, list) => `<div class="shead"><span>${title}</span></div><div class="cgrid">${list.map(card).join('')}</div>`;
  return '<p class="hint">Только красота: урон и здоровье не меняются. Костюм меняет героя в забеге и его портрет</p>' +
    stage + group('След при беге', DATA.cosmetics.filter(c => c.slot === 'trail')) + group('Эффект убийства', DATA.cosmetics.filter(c => c.slot === 'kill'));
}
// кадр ходьбы, выровненный по самой фигуре, а не по краям листа: у разных героев и костюмов поля разные
function walker(x, sh, f, cx, floor, height) {
  if (!sh.fit) {
    const [, c] = U.canvas(sh.im.naturalWidth, sh.fh); c.drawImage(sh.im, 0, 0);
    const fr = [0, 1, 2, 3].map(i => {
      const d = c.getImageData(i * sh.fw, 0, sh.fw, sh.fh).data; let top = sh.fh, bot = 0;
      for (let y = 0; y < sh.fh; y++) for (let px = 0; px < sh.fw; px++) if (d[(y * sh.fw + px) * 4 + 3] > 60) { if (y < top) top = y; bot = y; }
      let sum = 0, n = 0; // середина туловища
      for (let y = Math.round(top + (bot - top) * .35); y < top + (bot - top) * .65; y++) for (let px = 0; px < sh.fw; px++) if (d[(y * sh.fw + px) * 4 + 3] > 60) { sum += px; n++; }
      return { h: bot - top + 1, bot, mid: n ? sum / n : sh.fw / 2 };
    });
    sh.fit = { fr, h: fr.map(q => q.h).sort((a, b) => a - b)[2], bot: Math.max(...fr.map(q => q.bot)) };
  }
  const q = sh.fit.fr[f % 4], k = height / sh.fit.h;
  x.drawImage(sh.im, sh.fw * (f % 4), 0, sh.fw, sh.fh, cx - q.mid * k, floor - sh.fit.bot * k, sh.fw * k, sh.fh * k);
}
// живые превью: что именно изменится на выбранном сейчас герое
let prevRaf = 0;
const prevParts = new Map();
function drawPreviews(now) {
  prevRaf = 0;
  if (shopTab !== 'cs' || !$('shop').classList.contains('on')) { prevParts.clear(); return; }
  const t = now / 1000, h = lookHero || sel, keep = wears(h) ? skinOf(h) : null;
  for (const cv of $('shopList').querySelectorAll('canvas[data-prev]')) {
    const box = cv.getBoundingClientRect();
    if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
    const w = Math.round(box.width), ht = Math.round(box.height), dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== w * dpr || cv.height !== ht * dpr) { cv.width = w * dpr; cv.height = ht * dpr; }
    const x = cv.getContext('2d'), f = (t * 7 | 0) % 4, floor = ht - 14;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, ht);
    if (cv.dataset.prev === 'look') {
      // примерка: все идут одинаково — боком, один рост, ноги на одной линии
      ART.skin = lookAlt ? skinOf(h) : null;
      const name = ART.skinned(h), sh = ART.sheets[name];
      if (sh && (!lookAlt || name !== h)) walker(x, sh, f, w / 2, ht * .86, Math.min(ht * .66, w * .9));
      continue;
    }
    const c = DATA.cosmetics.find(q => q.id === cv.dataset.prev), S = Math.min(ART.SIZE[h], ht * .9);
    const st = prevParts.get(c.id) || { p: [], last: t, acc: 0 }; prevParts.set(c.id, st);
    const dt = Math.min(.05, t - st.last); st.last = t;
    const spray = (px, py, n, up, side) => { for (let i = 0; i < n; i++) st.p.push({ x: px + U.rand(-5, 5), y: py, vx: U.rand(-side, side), vy: -U.rand(up * .3, up), life: U.rand(.5, .9), age: 0, col: U.pick(c.cols) }); };
    if (c.slot === 'trail') {
      ART.skin = keep;
      st.acc += dt * 45; while (st.acc >= 1) { st.acc--; spray(w * .62, floor - 4, 1, 46, 10); }
      for (const p of st.p) p.vx -= 200 * dt;  // герой бежит вправо, след уезжает назад
      ART.frame(x, h, f, w * .66, floor, S);
    } else {
      ART.skin = keep;
      const cycle = (t % 1.8) / 1.8;
      if (cycle < .5) ART.frame(x, 'gul', f, w / 2, floor, 62, -1, cycle > .42);
      else if (!st.boom) { spray(w / 2, floor - 30, 40, 170, 100); for (const p of st.p) p.life += .35; st.boom = true; }
      if (cycle < .5) st.boom = false;
    }
    st.p = st.p.filter(p => (p.age += dt) < p.life);
    for (const p of st.p) { if (c.slot === 'kill') p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - p.age / p.life; x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, 4, 0, 7); x.fill(); x.globalAlpha *= .3; x.beginPath(); x.arc(p.x, p.y, 8, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  ART.skin = keep;
  prevRaf = requestAnimationFrame(drawPreviews);
}
function renderShop() {
  updNuts();
  for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.t === shopTab);
  $('shopReset').style.display = shopTab === 'up' ? '' : 'none';
  $('shopList').classList.toggle('grouped', shopTab !== 'up');
  if (shopTab !== 'up') { $('shopList').innerHTML = shopTab === 'ms' ? masteryHTML() : cosmeticsHTML(); if (shopTab === 'cs' && !prevRaf) prevRaf = requestAnimationFrame(drawPreviews); return; }
  $('shopList').innerHTML = DATA.meta.map(m => {
    const l = ML(m.id), maxed = l >= m.max, c = maxed ? 0 : COST(m, l);
    const pips = Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
    return `<div class="shopRow"><img src="${ICON(m.icon)}" alt=""><div><b>${m.name}</b><p>${m.desc}</p><span class="pips">${pips}</span></div>` +
      (maxed ? '<em>Максимум</em>' : `<button class="btn2 buy" data-id="${m.id}" ${NUTS < c ? 'data-poor="1"' : ''}><img src="${ICON('gold')}" alt="">${c}</button>`) + '</div>';
  }).join('');
}
$('shopList').addEventListener('click', e => {
  const look = e.target.closest('[data-look], [data-alt]');
  if (look) {
    if (look.dataset.look) pickLook(look.dataset.look); else lookAlt = look.dataset.alt === '1';
    SFX.ui(); renderShop(); return;
  }
  const b = e.target.closest('.buy'); if (!b) return;
  const poor = () => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };
  const pay = (c, patch) => { NUTS -= c; SAVE.commit({ nuts: NUTS, spent: (SAVE.data.spent || 0) + c, ...patch }); SFX.init(); SFX.ui(); };
  if (b.dataset.ms) {
    const id = b.dataset.ms, c = DATA.masteryCost[rank(id)];
    if (c === undefined) return;
    if (NUTS < c) return poor();
    pay(c, { mastery: { ...(SAVE.data.mastery || {}), [id]: rank(id) + 1 } }); renderShop(); return;
  }
  if (b.dataset.cos === 'std') {
    SAVE.commit({ cos: { own: { ...COS().own }, on: { ...COS().on, ['skin_' + lookHero]: '' } } }); SFX.ui();
    applyStyle(); refreshPortraits(); renderShop(); return;
  }
  if (b.dataset.cos) {
    const it = DATA.cosmetics.find(x => x.id === b.dataset.cos), own = { ...COS().own }, on = { ...COS().on };
    if (!own[it.id]) { if (NUTS < it.cost) return poor(); own[it.id] = 1; on[it.slot] = it.id; pay(it.cost, { cos: { own, on } }); }
    else { on[it.slot] = on[it.slot] === it.id ? '' : it.id; SAVE.commit({ cos: { own, on } }); SFX.ui(); }
    applyStyle(); refreshPortraits(); renderShop(); return;
  }
  const m = DATA.meta.find(x => x.id === b.dataset.id), l = ML(m.id), c = COST(m, l);
  if (l >= m.max) return;
  if (NUTS < c) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
  NUTS -= c; META[m.id] = l + 1; SAVE.commit({ nuts: NUTS, meta: META, spent: (SAVE.data.spent || 0) + c }); SFX.init(); SFX.ui(); renderShop();
});
$('shopTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; shopTab = b.dataset.t; SFX.ui(); renderShop(); };
refundOld();
applyStyle();
$('shopBtn').onclick = () => { hide('menu'); lookHero = null; renderShop(); show('shop'); };
$('shopBack').onclick = () => { hide('shop'); show('menu'); updNuts(); };
$('shopReset').onclick = () => {
  let back = 0; for (const m of DATA.meta) for (let i = 0; i < ML(m.id); i++) back += COST(m, i);
  if (!back) return;
  if ($('shopReset').dataset.ask !== '1') { $('shopReset').dataset.ask = '1'; $('shopReset').textContent = 'Точно? Получишь ' + back + ' гаек'; setTimeout(() => { $('shopReset').dataset.ask = ''; $('shopReset').textContent = 'Разобрать всё и вернуть гайки'; }, 3000); return; }
  NUTS += back; META = {}; SAVE.commit({ nuts: NUTS, meta: META, spent: Math.max(0, (SAVE.data.spent || 0) - back) }); $('shopReset').dataset.ask = ''; $('shopReset').textContent = 'Разобрать всё и вернуть гайки'; renderShop();
};
$('again').onclick = start; $('again2').onclick = start; $('toMenu').onclick = toMenu; $('toMenu2').onclick = toMenu;
$('cont').onclick = () => { hide('win'); S = 'play'; };
$('pauseBtn').onclick = togglePause; $('resume').onclick = togglePause;
$('quit').onclick = () => { hide('pause'); gameOver(true); };
let recFrom = 'menu';
const openRec = from => { recFrom = from; renderRecipes(from === 'pause'); hide(from); show('recipes'); };
$('recBtn').onclick = () => openRec('menu'); $('recBtn2').onclick = () => openRec('pause');
$('recBack').onclick = () => { hide('recipes'); show(recFrom); };
function syncSet() {
  $('langM').querySelector('em').textContent = I18N.lang === 'en' ? 'English' : 'Русский';
  $('gfx').textContent = RND.hq ? 'Графика: высокая' : 'Графика: экономная'; $('snd').textContent = SFX.on ? 'Звук: вкл' : 'Звук: выкл';
  $('mus').textContent = MUSIC.on ? 'Музыка: вкл' : 'Музыка: выкл'; $('musM').querySelector('em').textContent = MUSIC.on ? 'вкл' : 'выкл';
  $('gfxM').querySelector('em').textContent = RND.hq ? 'высокая' : 'экономная'; $('sndM').querySelector('em').textContent = SFX.on ? 'вкл' : 'выкл';
}
const tGfx = () => { RND.setQuality(!RND.hq); SAVE.commit({ gfx: RND.hq ? 1 : 0 }); syncSet(); };
const tSnd = () => { SFX.on = !SFX.on; SAVE.commit({ snd: SFX.on ? 1 : 0 }); syncSet(); if (SFX.on) { SFX.init(); SFX.tone(660, .06, 'triangle', .1); } };
const tMus = () => { MUSIC.on = !MUSIC.on; SAVE.commit({ mus: MUSIC.on ? 1 : 0 }); syncSet(); };
$('mus').onclick = tMus; $('musM').onclick = tMus;
$('gfx').onclick = tGfx; $('gfxM').onclick = tGfx; $('snd').onclick = tSnd; $('sndM').onclick = tSnd;
$('ctBtn').onclick = () => { renderContracts(); renderAch(); hide('menu'); show('ctr'); }; $('ctBack').onclick = () => { hide('ctr'); show('menu'); };
$('langM').onclick = () => I18N.set(I18N.lang === 'en' ? 'ru' : 'en');
for (const b of document.querySelectorAll('.langChip')) b.onclick = e => { e.stopPropagation(); I18N.set(I18N.lang === 'en' ? 'ru' : 'en'); };
$('statBtn').onclick = () => { renderStats(); hide('menu'); show('stat'); }; $('statBack').onclick = () => { hide('stat'); show('menu'); };
$('setBtn').onclick = () => { syncSet(); SAVE.setState(SAVE.cloudState); hide('menu'); show('settings'); }; $('setBack').onclick = () => { hide('settings'); show('menu'); };
// вкладку свернули или закрыли посреди забега: запоминаем, где остановились (конец забега это перезапишет)
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!runRec && S !== 'menu') sendRun(runWon ? 'win' : 'left'); if (S === 'play' || S === 'pause' || S === 'up' || S === 'chest') bank(); if (S === 'play') togglePause(); } });
window.addEventListener('pagehide', () => { if (S !== 'menu') bank(); });
// облако прислало более полный прогресс
SAVE.onChange = d => { lateUnlock(d); NUTS = d.nuts; META = d.meta; UNLOCK = d.unlock; best = d.best || 0; if (!UNLOCK[mapSel]) mapSel = 'suburb'; updNuts(); renderMaps(); SAVE.setState(SAVE.cloudState); };
$('bkCopy').onclick = async () => { const c = SAVE.exportCode(); $('bkCode').value = c; try { await navigator.clipboard.writeText(c); $('bkMsg').textContent = 'Код скопирован. Сохрани его где-нибудь.'; } catch (e) { $('bkMsg').textContent = 'Скопируй код из поля вручную.'; $('bkCode').select(); } };
$('bkLoad').onclick = () => { const ok = SAVE.importCode($('bkCode').value); $('bkMsg').textContent = ok ? 'Прогресс восстановлен.' : 'Код не подошёл. Проверь, что он вставлен целиком.'; if (ok) renderShop(); };
if (SD.gfx === 0) { RND.setQuality(false); $('gfx').textContent = 'Графика: экономная'; }
updNuts();
SAVE.setState(SAVE.cloudState);
if (SD.snd === 0) SFX.on = false;
if (SD.mus === 0) MUSIC.on = false; syncSet();

// ---------- цикл ----------
window.ICON = ICON;
resize();
// заставка: подгружаем всё и ждём касания (заодно включается звук на iPhone)
const EXTRA = [...Object.keys(DATA.heroes).map(h => 'assets/portraits/' + h + '.jpg'), ...DATA.cosmetics.filter(c => c.hero).map(c => 'assets/portraits/' + c.hero + '_' + c.id + '.jpg'), ...[...ICON_PNG].map(k => 'assets/icons/' + k + '.png')];
EXTRA.forEach(src => { const im = LOAD.track(new Image()); im.src = src; });
let fontsOk = !document.fonts; if (document.fonts) document.fonts.ready.then(() => { fontsOk = true; splashTick(); });
function splashTick() {
  if (!$('splash')) return;
  const p = Math.min(1, LOAD.p * (fontsOk ? 1 : .95)), done = LOAD.done >= LOAD.total && fontsOk;
  $('ldBar').style.width = (p * 100).toFixed(1) + '%';
  $('ver').textContent = 'v ' + DATA.version;
  $('ldTxt').textContent = done ? 'Готово' : 'Загружаем пригород… ' + Math.round(p * 100) + '%';
  if (window.__rzhErr && window.__rzhErr.length) __rzhShow();
  if (done && !$('splash').classList.contains('ready')) { $('splash').classList.add('ready'); $('playBtn').disabled = false; }
}
LOAD.cb = splashTick;
setTimeout(() => { if ($('splash') && !$('splash').classList.contains('ready')) { fontsOk = true; LOAD.done = LOAD.total; splashTick(); } }, 10000);
$('playBtn').onclick = () => { SFX.unlock(); SFX.ui(); $('splash').classList.add('out'); setTimeout(() => $('splash').remove(), 450); };
window.__rzhStarted = true;
ART.init(); splashTick();
try { R.init(document.getElementById('game')); } catch (e) { console.error(e); (window.__rzhErr || []).push('графика (WebGL) не включилась: ' + (e && e.message)); window.__rzhShow && __rzhShow(); }
reset(); buildSelect(); renderDaily(); splashTick();
let last = performance.now();
let frameErr = 0;
function frame(now) {
  requestAnimationFrame(frame);
  try { frameBody(now); } catch (e) {
    console.error(e);
    // не молчим: показываем причину на экране, чтобы можно было прислать
    if (!frameErr++) { const b = $('banner'); b.textContent = 'Сбой: ' + (e && e.message || e) + '. Обнови страницу'; b.className = 'on small'; b.style.opacity = 1; }
  }
}
function frameBody(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (S === 'play') {
    if (FX.stop > 0) FX.stop -= dt;
    else update(dt);
    hudT -= dt; if (hudT <= 0) { hud(); hudT = .05; }
  }
  // музыка: в меню и на паузе тише, после смерти молчит
  // музыка только в забеге: в меню, на паузе и на итогах тишина, слышны одни щелчки
  MUSIC.update(boss ? 3 : T > 180 || threat ? 2 : T > 60 ? 1 : 0, S === 'play' ? .2 : S === 'up' || S === 'chest' ? .09 : 0);
  // светлячки летают всегда
  for (const f of FLIES) { f.x += f.vx * dt + Math.sin(t + f.ph) * .3; f.y += f.vy * dt + Math.cos(t * .8 + f.ph) * .3; if (Math.abs(f.x - cam.x) > W * .7) f.x = cam.x + U.rand(-W / 2, W / 2); if (Math.abs(f.y - cam.y) > H * .7) f.y = cam.y + U.rand(-H / 2, H / 2); }
  if (S === 'menu') { cam.x += dt * 14; cam.y += dt * 6; hero.x = cam.x; hero.y = cam.y; drawPreview(t); }
  if (document.body.className !== 'st-' + S) document.body.className = 'st-' + S;
  draw(t, dt);
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && self === top) {
  addEventListener('load', () => setTimeout(async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      reg.active.postMessage({ cache: [location.href.split('#')[0], ...performance.getEntriesByType('resource').map(e => e.name)] });
    } catch (e) { console.warn('офлайн-режим не включился', e); }
  }, 1500));
}
window.__G = { get RIDES() { return RIDES; }, get GENS() { return GENS; }, get HAZ() { return HAZ; }, get ice() { return { cold, fires: FIRES, boss }; }, supply: () => { supplyT = 0; }, get SUPPLY() { return SUPPLY; }, get sel() { return sel; }, get mapSel() { return mapSel; }, get gold() { return gold; }, evoAll: () => { for (const k of ['staff','runes','sickle','bell','potion','revolver']) W8[k] = { lvl: 8, t: .2, sw: 0, evo: true }; renderSlots(); }, train: () => { trainT = 0; }, get TRAIN() { return TRAIN; }, unlock: () => { UNLOCK.swamp = true; UNLOCK.factory = true; UNLOCK.metro = true; renderMaps(); }, setMap: m => { mapSel = m; },  get HAM() { return HAM; }, drop: () => { for (const k of Object.keys(DATA.pickups)) GEMS.push({ x: hero.x + U.rand(-60, 60), y: hero.y + U.rand(-60, 60), z: 0, vz: 0, vx: 0, vy: 0, v: 1, kind: k, pull: false }); }, get S() { return S; }, start, get hero() { return hero; }, get E() { return E; }, setT: v => T = v, levelUp: () => { pendingLv++; }, map: id => { mapSel = id; }, give: (k, kind) => { if (kind === 'p') { PS[k] = 1; DATA.passives[k].apply(hero); } else W8[k] = { lvl: 8, t: .2, sw: 0 }; renderSlots(); }, chest: (dx, dy) => CHESTS.push({ x: hero.x + dx, y: hero.y + dy, t: 0 }), runes: () => { W8.runes = { lvl: 5, t: .2, sw: 0 }; }, gem: (x, y, v) => GEMS.push({ x, y, z: 0, vz: 0, vx: 0, vy: 0, v, kind: 'xp', pull: false }) };
})();
