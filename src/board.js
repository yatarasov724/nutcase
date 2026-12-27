// Общая таблица забега дня. Сервер — server/ (Cloudflare Worker + D1).
// PROD — адрес выложенного сервера; если пустой, на сайте таблица не показывается.
const BOARD = {
  PROD: 'https://nutcase-board.maybeowned.workers.dev',
  get url() { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8788' : this.PROD; },

  // случайный номер игрока: по нему сервер узнаёт свой результат, личного в нём нет
  player() {
    if (!SAVE.data.pid) SAVE.commit({ pid: [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('') });
    return SAVE.data.pid;
  },

  async call(path, body) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(this.url + path, { signal: ctl.signal, ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || r.status);
      return data;
    } finally { clearTimeout(to); }
  },

  // анонимная статистика забега. Тип text/plain и keepalive: запрос уходит, даже если вкладку закрывают
  run(data) {
    if (!this.url) return;
    fetch(this.url + '/run', { method: 'POST', keepalive: true, body: JSON.stringify(data) }).catch(() => {});
  },

  // лучший результат на карте, сохранённый на устройстве
  mine(map) { return (SAVE.data.maps || {})[map]; },

  // сервер запоминает начало забега, без этого новый рекорд в таблицу не попадёт
  begin(id) { if (this.url) fetch(this.url + '/start', { method: 'POST', keepalive: true, body: JSON.stringify({ id }) }).catch(() => {}); },

  // отправляет результат; если сервер его не засчитал, просто читает таблицу и помечает это
  async send(path, body, read, mine, keep) {
    try { return await this.call(path, body); } catch (e) {
      if (e.message !== 'run' && e.message !== 'score') throw e;
      mine.refused = 1; keep();
      return Object.assign(await this.call(read), { refused: e.message });
    }
  },

  map(map) {
    const m = this.mine(map), read = '/map?map=' + map + '&player=' + this.player();
    return SAVE.data.nick && m
      ? this.send('/map', { map, player: this.player(), nick: SAVE.data.nick, title: myTitle(), hero: m.hero, kills: m.kills, time: m.time, build: m.build, run: m.run }, read, m, () => SAVE.commit({ maps: SAVE.data.maps }))
      : this.call(read);
  },

  // вчерашняя таблица: кто победил и где был сам
  top(date) { return this.call('/top?date=' + date + '&player=' + this.player()); },

  // отправляет сегодняшний рекорд (если есть ник и результат) и возвращает таблицу
  load(date) {
    const d = SAVE.data.daily, mine = d && d.date === date && d.best > 0, read = '/top?date=' + date + '&player=' + this.player();
    return SAVE.data.nick && mine
      ? this.send('/score', { date, player: this.player(), nick: SAVE.data.nick, title: myTitle(), kills: d.best, time: d.time || 0, build: d.build, run: d.run }, read, d, () => SAVE.commit({ daily: d }))
      : this.call(read);
  },
};
