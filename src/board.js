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

  // лучший результат на карте, сохранённый на устройстве
  mine(map) { return (SAVE.data.maps || {})[map]; },

  map(map) {
    const m = this.mine(map);
    return SAVE.data.nick && m
      ? this.call('/map', { map, player: this.player(), nick: SAVE.data.nick, hero: m.hero, kills: m.kills, time: m.time })
      : this.call('/map?map=' + map + '&player=' + this.player());
  },

  // вчерашняя таблица: кто победил и где был сам
  top(date) { return this.call('/top?date=' + date + '&player=' + this.player()); },

  // отправляет сегодняшний рекорд (если есть ник и результат) и возвращает таблицу
  load(date) {
    const d = SAVE.data.daily, mine = d && d.date === date && d.best > 0;
    return SAVE.data.nick && mine
      ? this.call('/score', { date, player: this.player(), nick: SAVE.data.nick, kills: d.best, time: d.time || 0 })
      : this.call('/top?date=' + date + '&player=' + this.player());
  },
};
