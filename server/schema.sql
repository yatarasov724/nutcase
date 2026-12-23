CREATE TABLE IF NOT EXISTS scores (
  date   TEXT NOT NULL,
  player TEXT NOT NULL,
  nick   TEXT NOT NULL,
  kills  INTEGER NOT NULL,
  time   INTEGER NOT NULL,
  at     INTEGER NOT NULL,
  PRIMARY KEY (date, player)
);
CREATE INDEX IF NOT EXISTS scores_top ON scores (date, kills DESC, at);
-- зачёт по картам за всё время
CREATE TABLE IF NOT EXISTS map_scores (
  map    TEXT NOT NULL,
  player TEXT NOT NULL,
  nick   TEXT NOT NULL,
  hero   TEXT NOT NULL,
  kills  INTEGER NOT NULL,
  time   INTEGER NOT NULL,
  at     INTEGER NOT NULL,
  PRIMARY KEY (map, player)
);
CREATE INDEX IF NOT EXISTS map_scores_top ON map_scores (map, kills DESC, at);
