-- один раз для базы, созданной до званий и сборок
ALTER TABLE scores ADD COLUMN title TEXT NOT NULL DEFAULT '';
ALTER TABLE scores ADD COLUMN build TEXT NOT NULL DEFAULT '';
ALTER TABLE map_scores ADD COLUMN title TEXT NOT NULL DEFAULT '';
ALTER TABLE map_scores ADD COLUMN build TEXT NOT NULL DEFAULT '';
