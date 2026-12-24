// Сводка по анонимной статистике забегов.  node server/stats.mjs  (--local — по локальной базе)
import { execFileSync } from 'node:child_process';
const cwd = new URL('.', import.meta.url).pathname, local = process.argv.includes('--local');
const cf = (...a) => { const t = execFileSync('npx', ['cf', 'd1', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); return JSON.parse(t.slice(t.search(/^[[{]/m))); };
const id = local ? 'DB-nutcase-board' : cf('list').find(d => d.name === 'nutcase-board').uuid;
const res = cf('raw', id, ...(local ? ['--local'] : []), '--sql', 'SELECT * FROM runs ORDER BY at');
const { columns, rows } = [res].flat()[0].results;
const runs = rows.map(r => Object.fromEntries(columns.map((c, i) => [c, r[i]])));
if (!runs.length) { console.log('Забегов пока нет'); process.exit(0); }

const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, b) => Math.round(a / b * 100) + '%';
const line = (name, list) => console.log(`  ${name.padEnd(14)} ${String(list.length).padStart(4)}  держатся ${clock(median(list.map(r => r.time)))}  побед ${pct(list.filter(r => r.ending === 'win').length, list.length)}`);
const group = (title, key) => { console.log('\n' + title); const g = {}; for (const r of runs) (g[key(r)] ||= []).push(r); Object.entries(g).sort((a, b) => b[1].length - a[1].length).forEach(([k, l]) => line(k, l)); };

console.log(`Забегов: ${runs.length}. Обычно держатся ${clock(median(runs.map(r => r.time)))}.`);
group('Чем кончилось', r => ({ death: 'погиб', win: 'победил', quit: 'вышел сам', left: 'закрыл игру' })[r.ending]);
group('Новички и бывалые', r => r.n === 1 ? 'первый забег' : r.n <= 5 ? '2–5-й' : '6-й и дальше');
group('Устройство', r => r.touch ? 'телефон' : 'компьютер');
group('Герои', r => r.hero);
group('Карты', r => r.map);
console.log('\nНа какой минуте гибнут');
const dead = runs.filter(r => r.ending === 'death'), mins = {};
for (const r of dead) { const m = Math.min(10, Math.floor(r.time / 60)); mins[m] = (mins[m] || 0) + 1; }
for (let m = 0; m <= 10; m++) if (mins[m]) console.log(`  ${(m === 10 ? '10+' : String(m)).padStart(3)} мин  ${'█'.repeat(Math.ceil(mins[m] / dead.length * 40))} ${mins[m]}`);
for (const [title, field] of [['Оружие', 'weapons'], ['Предметы', 'passives']]) {
  console.log(`\n${title}: в скольких забегах берут, сколько с ним держатся, сколько раз стало суперорудием`);
  const g = {};
  for (const r of runs) for (const part of r[field].split(',').filter(Boolean)) { const [k, v] = part.split(':'); const x = g[k] ||= { t: [], evo: 0 }; x.t.push(r.time); if (v.endsWith('*')) x.evo++; }
  Object.entries(g).sort((a, b) => b[1].t.length - a[1].t.length).forEach(([k, x]) => console.log(`  ${k.padEnd(14)} ${pct(x.t.length, runs.length).padStart(4)}  ${clock(median(x.t))}${x.evo ? '  супер: ' + x.evo : ''}`));
}
