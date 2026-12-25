// Сохранения: прогресс игрока хранится в трёх местах, чтобы его нельзя было потерять.
// 1) localStorage (мгновенно, работает офлайн и при локальном запуске)
// 2) резервная копия в localStorage (предыдущая удачная версия, на случай битой записи)
// 3) облако артефакта (db, личный документ игрока) — переживает очистку браузера и смену устройства
// При загрузке все копии сливаются так, чтобы ничего не уменьшилось по ошибке.
const SAVE = {
  KEY: 'rzhav_save_v1', BAK: 'rzhav_save_v1_bak',
  data: null, db: null, ref: null, cloudReady: false, cloudState: 'local', timer: 0, onChange: null,

  blank() { return { v: 1, nuts: 0, spent: 0, earned: 0, meta: {}, unlock: { suburb: true }, best: 0, hero: 'bulldozer', map: 'suburb', gfx: 1, snd: 1, mus: 1, daily: null, nick: '', pid: '', tut: 0, title: '', maps: {}, stats: {}, contracts: null, wunl: {}, mastery: {}, cos: { own: {}, on: {} }, updated: 0 }; },

  valid(d) { return d && typeof d === 'object' && d.v === 1 && Number.isFinite(d.nuts) && d.meta && typeof d.meta === 'object'; },

  readLocal(k) { try { const d = JSON.parse(localStorage.getItem(k) || 'null'); return this.valid(d) ? d : null; } catch (e) { return null; } },

  // перенос со старых ключей nav_*
  legacy() {
    try {
      if (localStorage.getItem('nav_nuts') === null && localStorage.getItem('nav_meta') === null && localStorage.getItem('nav_best') === null) return null;
      const d = this.blank();
      d.nuts = +localStorage.getItem('nav_nuts') || 0;
      d.meta = JSON.parse(localStorage.getItem('nav_meta') || '{}');
      d.unlock = Object.assign({ suburb: true }, JSON.parse(localStorage.getItem('nav_maps') || '{}'));
      d.best = +localStorage.getItem('nav_best') || 0;
      d.hero = localStorage.getItem('nav_hero') || 'bulldozer';
      d.map = localStorage.getItem('nav_map') || 'suburb';
      d.gfx = localStorage.getItem('nav_gfx') === '0' ? 0 : 1;
      d.updated = 1;
      return d;
    } catch (e) { return null; }
  },

  // счётчики только растут: берём максимум по каждому полю, вложенные объекты — рекурсивно
  maxMerge(a, b) { const o = { ...a }; for (const k in b) o[k] = typeof b[k] === 'object' && b[k] ? this.maxMerge(a[k] || {}, b[k]) : Math.max(a[k] || 0, b[k] || 0); return o; },

  // слияние: прогресс только растёт; гайки — из более свежей копии
  merge(a, b) {
    if (!a) return b; if (!b) return a;
    const [nw, ol] = (b.updated || 0) > (a.updated || 0) ? [b, a] : [a, b];
    const m = { ...this.blank(), ...nw };
    m.meta = { ...ol.meta }; for (const k in nw.meta) m.meta[k] = Math.max(nw.meta[k] || 0, ol.meta[k] || 0);
    m.wunl = { ...(ol.wunl || {}), ...(nw.wunl || {}) };
    m.mastery = this.maxMerge(ol.mastery || {}, nw.mastery || {});
    m.cos = { own: { ...((ol.cos || {}).own || {}), ...((nw.cos || {}).own || {}) }, on: (nw.cos || {}).on || (ol.cos || {}).on || {}, ref: { ...((ol.cos || {}).ref || {}), ...((nw.cos || {}).ref || {}) } };
    m.unlock = { ...ol.unlock, ...nw.unlock }; for (const k in ol.unlock) if (ol.unlock[k]) m.unlock[k] = true;
    m.best = Math.max(nw.best || 0, ol.best || 0);
    // зачёт по картам: по каждой берём лучшее
    m.maps = { ...(ol.maps || {}) }; for (const k in nw.maps) if (!m.maps[k] || nw.maps[k].kills >= m.maps[k].kills) m.maps[k] = nw.maps[k];
    m.stats = this.maxMerge(ol.stats || {}, nw.stats || {});
    m.contracts = ((ol.contracts || {}).seq || 0) > ((nw.contracts || {}).seq || 0) ? ol.contracts : nw.contracts || ol.contracts || null;
    // забег дня: свежая дата; в один день — лучший результат
    const da = ol.daily, db_ = nw.daily;
    m.daily = !da ? db_ || null : !db_ ? da : da.date === db_.date ? ((db_.best || 0) >= (da.best || 0) ? db_ : da) : da.date > db_.date ? da : db_;
    m.nick = nw.nick || ol.nick || ''; m.pid = nw.pid || ol.pid || ''; m.tut = Math.max(nw.tut || 0, ol.tut || 0);
    m.earned = Math.max(nw.earned || 0, ol.earned || 0);
    m.spent = Math.max(nw.spent || 0, ol.spent || 0);
    // гайки: свежая копия, но не меньше, чем «заработано минус потрачено» по максимумам
    m.nuts = Math.max(nw.nuts, Math.max(0, m.earned - m.spent));
    return m;
  },

  load() {
    const main = this.readLocal(this.KEY), bak = this.readLocal(this.BAK);
    this.data = this.merge(main, bak) || this.blank();
    // одноразовый перенос прогресса из старой версии игры
    if (!this.data.migrated) {
      const leg = this.legacy();
      if (leg) {
        const d = this.data;
        d.nuts = Math.max(d.nuts, leg.nuts); d.best = Math.max(d.best, leg.best);
        for (const k in leg.meta) d.meta[k] = Math.max(d.meta[k] || 0, leg.meta[k]);
        for (const k in leg.unlock) if (leg.unlock[k]) d.unlock[k] = true;
        if (!main) { d.hero = leg.hero; d.map = leg.map; d.gfx = leg.gfx; }
      }
      this.data.migrated = true; this.data.updated = Date.now();
    }
    this.writeLocal();
    this.initCloud();
    window.addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); });
    return this.data;
  },

  writeLocal() {
    try {
      const cur = localStorage.getItem(this.KEY);
      if (cur && this.valid(JSON.parse(cur))) localStorage.setItem(this.BAK, cur);
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
    } catch (e) {}
  },

  // любое изменение: сразу локально, в облако — с задержкой
  commit(patch) {
    Object.assign(this.data, patch || {});
    this.data.updated = Date.now();
    this.writeLocal();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.pushCloud(), 1200);
  },
  flush() { clearTimeout(this.timer); this.writeLocal(); this.pushCloud(); },

  async initCloud() {
    try {
      if (!window.claude || !window.claude.use) { this.setState('local'); return; }
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) { this.setState('local'); return; }
      const id = await user.id();
      if (!id) { this.setState('local'); return; }
      this.db = db; this.ref = db.doc('data/users/' + id + '/progress');
      this.setState('sync');
      // ждём ответа с сервера (не из кэша), иначе не пишем, чтобы не затереть облако
      await new Promise((res, rej) => {
        const to = setTimeout(() => rej(new Error('timeout')), 10000);
        const un = this.ref.onSnapshot(snap => {
          if (snap.metadata && snap.metadata.fromCache) return;
          clearTimeout(to); un && un();
          const c = snap.exists ? snap.data() : null;
          if (c && this.valid(c)) {
            const before = JSON.stringify(this.data);
            this.data = this.merge(this.data, JSON.parse(JSON.stringify(c)));
            this.writeLocal();
            if (JSON.stringify(this.data) !== before && this.onChange) this.onChange(this.data);
          }
          res();
        }, err => { clearTimeout(to); rej(err); });
      });
      this.cloudReady = true;
      await this.pushCloud();
    } catch (e) {
      this.setState('local');
      setTimeout(() => { if (!this.cloudReady) this.initCloud(); }, 20000);
    }
  },

  async pushCloud() {
    if (!this.cloudReady || !this.ref) return;
    try { await this.ref.set(JSON.parse(JSON.stringify(this.data))); this.setState('cloud'); }
    catch (e) { this.setState('local'); clearTimeout(this.timer); this.timer = setTimeout(() => this.pushCloud(), 8000); }
  },

  setState(s) { this.cloudState = s; const el = document.getElementById('saveState'); if (el) el.textContent = { cloud: 'Сохранено в облаке', sync: 'Сохраняю…', local: 'Сохранено на этом устройстве' }[s]; },

  // резервный код: можно скопировать и восстановить вручную
  exportCode() { return 'RZH1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.data)))); },
  importCode(code) {
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^RZH1\./, '')))));
      if (!this.valid(d)) return false;
      const n = Math.max(this.data.nuts, d.nuts); this.data = this.merge(this.data, d); this.data.nuts = n; this.commit(); if (this.onChange) this.onChange(this.data); return true;
    } catch (e) { return false; }
  },
};
