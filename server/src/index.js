// Таблица забега дня. Храним только ник, случайный номер игрока и результат.
const ORIGINS = [/^https:\/\/yatarasov724\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const BAD = /(ху[йяеё]|пизд|бля|заеб|уеб|(^|\s)[её]б|мудак|пид[оа]р|fuck|shit|nigg|cunt|fag)/i;

const reply = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...(origin ? { 'access-control-allow-origin': origin, vary: 'origin' } : {}),
  },
});

// даты с клиента местные, поэтому пускаем вчера, сегодня и завтра по UTC
const dayOk = (d, from = -1) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
  [-2, -1, 0, 1].filter(k => k >= from).some(k => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10) === d);
const idOk = p => typeof p === 'string' && /^[0-9a-f]{32}$/.test(p);

// «карта@N» — зачёт на сложности N
const MAPS = ['suburb', 'swamp', 'factory', 'metro', 'port', 'night', 'park'].flatMap(m => [m, m + '@1', m + '@2']), HEROES = ['bulldozer', 'acid', 'soyka', 'tesla', 'baryga'];
const nickOk = n => /^[\p{L}\p{N} _.-]{2,16}$/u.test(n) && !BAD.test(n);
// отсев явной чуши: столько мутантов за это время не положить
const scoreOk = (kills, time) => Number.isInteger(kills) && Number.isInteger(time) && kills >= 0 && time >= 0 && time <= 7200 && kills <= 60 + time * 20;

// статистика забега: берём только известные поля, повторная запись того же забега его обновляет
const LIST = /^([a-z]{2,12}:\d{1,2}\*?(,|$)){0,12}$/;
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
async function saveRun(db, b) {
  if (!idOk(b?.id) || !MAPS.includes(b.map) || !HEROES.includes(b.hero) || !['death', 'win', 'quit', 'left'].includes(b.ending)) return false;
  if (!int(b.time, 7200) || !int(b.kills, 200000) || !int(b.lvl, 999) || !int(b.n, 100000)) return false;
  if (typeof b.weapons !== 'string' || typeof b.passives !== 'string' || !LIST.test(b.weapons) || !LIST.test(b.passives)) return false;
  await db.prepare(`INSERT INTO runs (id, at, map, hero, daily, n, touch, time, kills, lvl, ending, weapons, passives) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET at = excluded.at, time = excluded.time, kills = excluded.kills, lvl = excluded.lvl,
      ending = excluded.ending, weapons = excluded.weapons, passives = excluded.passives WHERE excluded.time >= runs.time`)
    .bind(b.id, Date.now(), b.map, b.hero, b.daily ? 1 : 0, b.n, b.touch ? 1 : 0, b.time, b.kills, b.lvl, b.ending, b.weapons, b.passives).run();
  return true;
}

const TITLES = ['cleaner', 'smith', 'butcher', 'cyclops', 'swamp', 'foreman', 'legend'];
const titleOk = t => TITLES.includes(t) ? t : '';
// сборка: «оружие|предметы», у каждого ключ и уровень
const buildOk = v => typeof v === 'string' && v.length <= 300 && v.split('|').length === 2 && v.split('|').every(p => LIST.test(p)) ? v : '';

// Новый рекорд принимаем, только если забег был начат на сервере и с тех пор прошло не меньше его времени.
// Результат не выше уже записанного пропускаем: так меняются ник и звание.
async function verified(db, old, b) {
  if (old && b.kills <= old.kills) return true;
  if (!idOk(b.run)) return false;
  const s = await db.prepare('SELECT at, player FROM starts WHERE id = ?').bind(b.run).first();
  if (!s || (s.player && s.player !== b.player) || Date.now() - s.at < (b.time - 30) * 1000) return false;
  await db.prepare('UPDATE starts SET player = ? WHERE id = ?').bind(b.player, b.run).run();
  return true;
}

async function mapTop(db, map, player) {
  const { results } = await db.prepare('SELECT player, nick, hero, kills, time, title, build FROM map_scores WHERE map = ? ORDER BY kills DESC, at LIMIT 20').bind(map).all();
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM map_scores WHERE map = ?').bind(map).first()).n;
  let rank = 0;
  if (idOk(player)) {
    const me = await db.prepare('SELECT kills, at FROM map_scores WHERE map = ? AND player = ?').bind(map, player).first();
    if (me) rank = 1 + (await db.prepare('SELECT COUNT(*) AS n FROM map_scores WHERE map = ? AND (kills > ? OR (kills = ? AND at < ?))').bind(map, me.kills, me.kills, me.at).first()).n;
  }
  return { top: results.map(r => ({ nick: r.nick, hero: r.hero, kills: r.kills, time: r.time, title: r.title, build: r.build, me: r.player === player })), rank, total };
}

async function top(db, date, player) {
  const { results } = await db.prepare('SELECT player, nick, kills, time, title, build FROM scores WHERE date = ? ORDER BY kills DESC, at LIMIT 20').bind(date).all();
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE date = ?').bind(date).first()).n;
  let rank = 0;
  if (idOk(player)) {
    const me = await db.prepare('SELECT kills, at FROM scores WHERE date = ? AND player = ?').bind(date, player).first();
    if (me) rank = 1 + (await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE date = ? AND (kills > ? OR (kills = ? AND at < ?))').bind(date, me.kills, me.kills, me.at).first()).n;
  }
  // номера игроков наружу не отдаём: по ним можно было бы переписать чужой результат
  return { top: results.map(r => ({ nick: r.nick, kills: r.kills, time: r.time, title: r.title, build: r.build, me: r.player === player })), rank, total };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), from = request.headers.get('origin');
    const origin = from && ORIGINS.some(r => r.test(from)) ? from : null;
    if (from && !origin) return reply({ error: 'origin' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin || '', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });

    // только запись: читать статистику через этот адрес нельзя
    if (request.method === 'POST' && url.pathname === '/run') {
      if (!origin) return reply({ error: 'origin' }, 403);
      const text = await request.text();
      if (text.length > 1000) return reply({ error: 'size' }, 413, origin);
      let b; try { b = JSON.parse(text); } catch (e) { return reply({ error: 'json' }, 400, origin); }
      return (await saveRun(env.DB, b)) ? reply({ ok: true }, 200, origin) : reply({ error: 'run' }, 400, origin);
    }

    if (request.method === 'POST' && url.pathname === '/start') {
      if (!origin) return reply({ error: 'origin' }, 403);
      const text = await request.text();
      if (text.length > 100) return reply({ error: 'size' }, 413, origin);
      let b; try { b = JSON.parse(text); } catch (e) { return reply({ error: 'json' }, 400, origin); }
      if (!idOk(b?.id)) return reply({ error: 'run' }, 400, origin);
      await env.DB.prepare('DELETE FROM starts WHERE at < ?').bind(Date.now() - 2 * 864e5).run();
      await env.DB.prepare('INSERT OR IGNORE INTO starts (id, at) VALUES (?, ?)').bind(b.id, Date.now()).run();
      return reply({ ok: true }, 200, origin);
    }

    if (request.method === 'GET' && url.pathname === '/top') {
      const date = url.searchParams.get('date');
      if (!dayOk(date, -2)) return reply({ error: 'date' }, 400, origin);
      return reply(await top(env.DB, date, url.searchParams.get('player')), 200, origin);
    }

    if (request.method === 'GET' && url.pathname === '/map') {
      const map = url.searchParams.get('map');
      if (!MAPS.includes(map)) return reply({ error: 'map' }, 400, origin);
      return reply(await mapTop(env.DB, map, url.searchParams.get('player')), 200, origin);
    }

    if (request.method === 'POST' && url.pathname === '/map') {
      const text = await request.text();
      if (text.length > 500) return reply({ error: 'size' }, 413, origin);
      let b; try { b = JSON.parse(text); } catch (e) { return reply({ error: 'json' }, 400, origin); }
      const nick = String(b?.nick ?? '').trim().replace(/\s+/g, ' ');
      if (!MAPS.includes(b?.map) || !HEROES.includes(b.hero)) return reply({ error: 'map' }, 400, origin);
      if (!idOk(b.player)) return reply({ error: 'player' }, 400, origin);
      if (!nickOk(nick)) return reply({ error: 'nick' }, 400, origin);
      if (!scoreOk(b.kills, b.time)) return reply({ error: 'score' }, 400, origin);
      const old = await env.DB.prepare('SELECT kills FROM map_scores WHERE map = ? AND player = ?').bind(b.map, b.player).first();
      if (!(await verified(env.DB, old, b))) return reply({ error: 'run' }, 400, origin);
      await env.DB.prepare(`INSERT INTO map_scores (map, player, nick, hero, kills, time, at, title, build) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (map, player) DO UPDATE SET nick = excluded.nick, title = excluded.title,
          build = CASE WHEN excluded.kills >= map_scores.kills AND excluded.build != '' THEN excluded.build ELSE map_scores.build END,
          hero = CASE WHEN excluded.kills > map_scores.kills THEN excluded.hero ELSE map_scores.hero END,
          time = CASE WHEN excluded.kills > map_scores.kills THEN excluded.time ELSE map_scores.time END,
          at = CASE WHEN excluded.kills > map_scores.kills THEN excluded.at ELSE map_scores.at END,
          kills = MAX(map_scores.kills, excluded.kills)`).bind(b.map, b.player, nick, b.hero, b.kills, b.time, Date.now(), titleOk(b.title), buildOk(b.build)).run();
      return reply(await mapTop(env.DB, b.map, b.player), 200, origin);
    }

    if (request.method === 'POST' && url.pathname === '/score') {
      const text = await request.text();
      if (text.length > 500) return reply({ error: 'size' }, 413, origin);
      let b; try { b = JSON.parse(text); } catch (e) { return reply({ error: 'json' }, 400, origin); }
      const nick = String(b?.nick ?? '').trim().replace(/\s+/g, ' ');
      if (!dayOk(b?.date)) return reply({ error: 'date' }, 400, origin);
      if (!idOk(b.player)) return reply({ error: 'player' }, 400, origin);
      if (!/^[\p{L}\p{N} _.-]{2,16}$/u.test(nick) || BAD.test(nick)) return reply({ error: 'nick' }, 400, origin);
      // отсев явной чуши: столько мутантов за это время не положить
      const { kills, time } = b;
      if (!Number.isInteger(kills) || !Number.isInteger(time) || kills < 0 || time < 0 || time > 7200 || kills > 60 + time * 20) return reply({ error: 'score' }, 400, origin);
      const old = await env.DB.prepare('SELECT kills FROM scores WHERE date = ? AND player = ?').bind(b.date, b.player).first();
      if (!(await verified(env.DB, old, b))) return reply({ error: 'run' }, 400, origin);
      await env.DB.prepare(`INSERT INTO scores (date, player, nick, kills, time, at, title, build) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (date, player) DO UPDATE SET nick = excluded.nick, title = excluded.title,
          build = CASE WHEN excluded.kills >= scores.kills AND excluded.build != '' THEN excluded.build ELSE scores.build END,
          time = CASE WHEN excluded.kills > scores.kills THEN excluded.time ELSE scores.time END,
          at = CASE WHEN excluded.kills > scores.kills THEN excluded.at ELSE scores.at END,
          kills = MAX(scores.kills, excluded.kills)`).bind(b.date, b.player, nick, kills, time, Date.now(), titleOk(b.title), buildOk(b.build)).run();
      return reply(await top(env.DB, b.date, b.player), 200, origin);
    }
    return reply({ error: 'not found' }, 404, origin);
  },
};
