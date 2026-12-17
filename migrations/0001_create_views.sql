-- One row per badge slug, holding its running view count.
CREATE TABLE IF NOT EXISTS views (
	slug TEXT PRIMARY KEY NOT NULL,
	count INTEGER NOT NULL DEFAULT 0
);
