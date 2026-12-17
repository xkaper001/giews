-- Cache of GitHub username lookups, so most views never call the GitHub API.
-- found is 1 when GitHub knows the user and 0 when it answered 404.
CREATE TABLE IF NOT EXISTS github_users (
	login TEXT PRIMARY KEY NOT NULL,
	found INTEGER NOT NULL,
	checked_at INTEGER NOT NULL
);
