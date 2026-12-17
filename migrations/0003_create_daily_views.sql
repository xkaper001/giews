-- Views per user per UTC day, for the history chart on the landing page.
-- Counting starts when this table is added, so it has no days before that.
CREATE TABLE IF NOT EXISTS daily_views (
	slug TEXT NOT NULL,
	day TEXT NOT NULL,
	count INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (slug, day)
);
