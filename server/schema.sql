CREATE TABLE IF NOT EXISTS scores (
  date   TEXT NOT NULL,
  player TEXT NOT NULL,
  nick   TEXT NOT NULL,
  kills  INTEGER NOT NULL,
  time   INTEGER NOT NULL,
  at     INTEGER NOT NULL,
  title  TEXT NOT NULL DEFAULT '',
  build  TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (date, player)
);
CREATE INDEX IF NOT EXISTS scores_top ON scores (date, kills DESC, at);
-- анонимная статистика забегов: ни ника, ни номера игрока; id — случайный номер самого забега
CREATE TABLE IF NOT EXISTS runs (
  id       TEXT PRIMARY KEY,
  at       INTEGER NOT NULL,
  map      TEXT NOT NULL,
  hero     TEXT NOT NULL,
  daily    INTEGER NOT NULL,
  n        INTEGER NOT NULL,
  touch    INTEGER NOT NULL,
  time     INTEGER NOT NULL,
  kills    INTEGER NOT NULL,
  lvl      INTEGER NOT NULL,
  ending   TEXT NOT NULL,
  weapons  TEXT NOT NULL,
  passives TEXT NOT NULL
);
-- зачёт по картам за всё время
CREATE TABLE IF NOT EXISTS map_scores (
  map    TEXT NOT NULL,
  player TEXT NOT NULL,
  nick   TEXT NOT NULL,
  hero   TEXT NOT NULL,
  kills  INTEGER NOT NULL,
  time   INTEGER NOT NULL,
  at     INTEGER NOT NULL,
  title  TEXT NOT NULL DEFAULT '',
  build  TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (map, player)
);
CREATE INDEX IF NOT EXISTS map_scores_top ON map_scores (map, kills DESC, at);
-- начатые забеги: результат в таблицу принимается, только если с начала прошло не меньше времени забега
CREATE TABLE IF NOT EXISTS starts (
  id     TEXT PRIMARY KEY,
  at     INTEGER NOT NULL,
  player TEXT NOT NULL DEFAULT ''
);
