import { env } from "cloudflare:workers";
import { badgePreview, templatePreview, templatesApi, utcDay, viewsApi } from "./api.ts";
import { checkGitHubUser, isValidUsername } from "./github.ts";
import { renderBadge, resolveBadge } from "./badges.ts";
import { errorSvg, svgResponse } from "./svg.ts";

export default {
	async fetch(request): Promise<Response> {
		if (request.method !== "GET" && request.method !== "HEAD") {
			return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
		}

		const url = new URL(request.url);

		// The landing page and its files are static assets, served before the
		// Worker runs. The read-only lookups under /api/ never add a view.
		const api = /^\/api\/(views|badge)\/([^/]+)(?:\/([^/]+))?\/?$/.exec(url.pathname);
		if (api) {
			const login = safeDecode(api[2] ?? "");
			try {
				return await (api[1] === "views"
					? viewsApi(login)
					: badgePreview(login, api[3] && safeDecode(api[3]), url.searchParams));
			} catch (err) {
				console.error("Failed to read view count", err);
				return Response.json(
					{ error: "internal", message: "Something went wrong." },
					{ status: 500 },
				);
			}
		}
		if (url.pathname === "/api/templates" || url.pathname === "/api/templates/") {
			return templatesApi();
		}
		const preview = /^\/api\/preview\/([^/]+)\/?$/.exec(url.pathname);
		if (preview) {
			return templatePreview(safeDecode(preview[1] ?? ""), url.searchParams);
		}
		if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
			return Response.json({ error: "not_found", message: "Unknown API route." }, { status: 404 });
		}

		const [rawSlug, style] = url.pathname.split("/").filter(Boolean).map(safeDecode);

		if (!rawSlug) {
			return svgResponse(errorSvg("Error: Invalid Path. Usage: /:username/:style"), 400);
		}
		if (!isValidUsername(rawSlug)) {
			return svgResponse(errorSvg("Error: Not a valid GitHub username"), 400);
		}
		// GitHub usernames are case-insensitive, so XKaper001 and xkaper001 share a count.
		const slug = rawSlug.toLowerCase();

		// A HEAD request (for example from a link checker) must not count as a view.
		if (request.method === "HEAD") {
			return svgResponse(null);
		}

		try {
			const user = await checkGitHubUser(slug);
			if (user === "missing") {
				return svgResponse(errorSvg("Error: GitHub user not found"), 404);
			}
			if (user === "unavailable") {
				return svgResponse(errorSvg("Error: GitHub is unavailable, try again later"), 503);
			}

			// Each statement is atomic: create the row on first view, otherwise add one.
			const [total] = await env.DB.batch<{ count: number }>([
				env.DB.prepare(
					`INSERT INTO views (slug, count) VALUES (?1, 1)
					 ON CONFLICT (slug) DO UPDATE SET count = count + 1
					 RETURNING count`,
				).bind(slug),
				env.DB.prepare(
					`INSERT INTO daily_views (slug, day, count) VALUES (?1, ?2, 1)
					 ON CONFLICT (slug, day) DO UPDATE SET count = count + 1`,
				).bind(slug, utcDay(Date.now())),
			]);

			return svgResponse(
				renderBadge(resolveBadge(style, url.searchParams), total?.results[0]?.count ?? 1),
			);
		} catch (err) {
			console.error("Failed to update view count", err);
			return svgResponse(errorSvg("Error"), 500);
		}
	},
} satisfies ExportedHandler;

function safeDecode(part: string): string {
	try {
		return decodeURIComponent(part);
	} catch {
		return part;
	}
}
