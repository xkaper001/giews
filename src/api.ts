import { env } from "cloudflare:workers";
import { checkGitHubUser, isValidUsername } from "./github.ts";
import { TEMPLATES, badgeStyle, renderBadge } from "./badges.ts";
import { errorSvg, svgResponse } from "./svg.ts";

const HISTORY_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

const jsonHeaders = {
	"Content-Type": "application/json; charset=utf-8",
	"Cache-Control": "no-store",
	"Access-Control-Allow-Origin": "*",
};

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

export function utcDay(time: number): string {
	return new Date(time).toISOString().slice(0, 10);
}

/**
 * GET /api/views/:username — the view count and daily history for a user.
 * Read-only: looking a user up never adds a view.
 */
export async function viewsApi(rawLogin: string, now = Date.now()): Promise<Response> {
	if (!isValidUsername(rawLogin)) {
		return json({ error: "invalid_username", message: "That isn't a valid GitHub username." }, 400);
	}
	const login = rawLogin.toLowerCase();

	const user = await checkGitHubUser(login, now);
	if (user === "missing") {
		return json({ error: "not_found", message: "GitHub has no user with that name." }, 404);
	}
	if (user === "unavailable") {
		return json(
			{
				error: "github_unavailable",
				message: "GitHub can't be reached right now. Try again in a minute.",
			},
			503,
		);
	}

	const firstDay = utcDay(now - (HISTORY_DAYS - 1) * DAY_MS);
	const [total, days, since] = await env.DB.batch<{
		count?: number;
		day?: string;
		first?: string | null;
	}>([
		env.DB.prepare("SELECT count FROM views WHERE slug = ?1").bind(login),
		env.DB.prepare(
			"SELECT day, count FROM daily_views WHERE slug = ?1 AND day >= ?2 ORDER BY day",
		).bind(login, firstDay),
		env.DB.prepare("SELECT MIN(day) AS first FROM daily_views WHERE slug = ?1").bind(login),
	]);

	const byDay = new Map(days.results.map((row) => [row.day, row.count ?? 0]));
	const history = Array.from({ length: HISTORY_DAYS }, (_, i) => {
		const day = utcDay(now - (HISTORY_DAYS - 1 - i) * DAY_MS);
		return { day, views: byDay.get(day) ?? 0 };
	});

	return json({
		username: login,
		views: total.results[0]?.count ?? 0,
		trackedSince: since.results[0]?.first ?? null,
		history,
	});
}

/**
 * GET /api/badge/:username/:style? — the badge as it looks now, for the landing
 * page's preview. Read-only: unlike /:username it never adds a view.
 */
export async function badgePreview(rawLogin: string, style?: string): Promise<Response> {
	if (!isValidUsername(rawLogin)) {
		return svgResponse(errorSvg("Error: Not a valid GitHub username"), 400);
	}
	const login = rawLogin.toLowerCase();
	const user = await checkGitHubUser(login);
	if (user === "missing") return svgResponse(errorSvg("Error: GitHub user not found"), 404);
	if (user === "unavailable") {
		return svgResponse(errorSvg("Error: GitHub is unavailable, try again later"), 503);
	}
	const row = await env.DB.prepare("SELECT count FROM views WHERE slug = ?1")
		.bind(login)
		.first<{ count: number }>();
	return svgResponse(renderBadge(badgeStyle(style), row?.count ?? 0));
}

const SAMPLE_COUNT = 1234;

/**
 * GET /api/preview/:template?n=1234 — a template drawn with the given number.
 * It reads nothing and counts nothing, so the templates page can show every
 * template at once, and browsers and Cloudflare may cache the result.
 */
export function templatePreview(style: string, n: string | null): Response {
	const count = n && /^\d{1,9}$/.test(n) ? Number(n) : SAMPLE_COUNT;
	return new Response(renderBadge(badgeStyle(style), count), {
		headers: {
			"Content-Type": "image/svg+xml",
			"Cache-Control": "public, max-age=86400",
			"Access-Control-Allow-Origin": "*",
		},
	});
}

/** GET /api/templates — every template's name, title and category, for the page. */
export function templatesApi(): Response {
	const templates = TEMPLATES.map(({ name, title, category, dark, featured }) => ({
		name,
		title,
		category,
		dark,
		featured,
	}));
	return new Response(JSON.stringify({ count: templates.length, templates }), {
		headers: { ...jsonHeaders, "Cache-Control": "public, max-age=3600" },
	});
}
