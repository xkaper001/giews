import { env } from "cloudflare:workers";

// GitHub usernames: 1 to 39 letters, digits or single hyphens, with no hyphen
// at the start or end.
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// How long a lookup result is trusted before GitHub is asked again.
const FOUND_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MISSING_TTL_MS = 24 * 60 * 60 * 1000;

const USER_AGENT = "giews (+https://giews.xkaper.dev)";

export type UserCheck = "found" | "missing" | "unavailable";

export function isValidUsername(value: string): boolean {
	return USERNAME_PATTERN.test(value);
}

/**
 * Whether `login` is a GitHub user. Answers from the D1 cache when it is fresh,
 * otherwise asks GitHub and caches a 200 or 404. Rate limits and outages are
 * never cached; a stale cached answer is used instead when there is one.
 */
export async function checkGitHubUser(login: string, now = Date.now()): Promise<UserCheck> {
	const cached = await env.DB.prepare("SELECT found, checked_at FROM github_users WHERE login = ?1")
		.bind(login)
		.first<{ found: number; checked_at: number }>();

	if (cached) {
		const ttl = cached.found ? FOUND_TTL_MS : MISSING_TTL_MS;
		if (now - cached.checked_at < ttl) {
			return cached.found ? "found" : "missing";
		}
	}

	const fresh = await askGitHub(login);
	if (fresh === "unavailable") {
		if (cached) return cached.found ? "found" : "missing";
		return "unavailable";
	}

	await env.DB.prepare(
		`INSERT INTO github_users (login, found, checked_at) VALUES (?1, ?2, ?3)
		 ON CONFLICT (login) DO UPDATE SET found = excluded.found, checked_at = excluded.checked_at`,
	)
		.bind(login, fresh === "found" ? 1 : 0, now)
		.run();

	return fresh;
}

async function askGitHub(login: string): Promise<UserCheck> {
	const headers: Record<string, string> = {
		Accept: "application/vnd.github+json",
		"User-Agent": USER_AGENT,
		"X-GitHub-Api-Version": "2022-11-28",
	};
	const token = (env as { GITHUB_TOKEN?: string }).GITHUB_TOKEN;
	if (token) headers.Authorization = `Bearer ${token}`;

	try {
		const response = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
			headers,
		});
		if (response.status === 200) return "found";
		if (response.status === 404) return "missing";
		console.warn("GitHub user lookup failed", {
			status: response.status,
			rateLimitRemaining: response.headers.get("x-ratelimit-remaining"),
		});
		return "unavailable";
	} catch (err) {
		console.warn("GitHub user lookup failed", err);
		return "unavailable";
	}
}
