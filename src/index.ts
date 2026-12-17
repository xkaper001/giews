import { env } from "cloudflare:workers";
import { checkGitHubUser, isValidUsername } from "./github.ts";
import { errorSvg, glitchSvg, svgResponse, terminalSvg } from "./svg.ts";

export default {
	async fetch(request): Promise<Response> {
		if (request.method !== "GET" && request.method !== "HEAD") {
			return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
		}

		const url = new URL(request.url);
		const [rawSlug, style = "terminal"] = url.pathname.split("/").filter(Boolean).map(safeDecode);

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

		if (style === "glitch") {
			return svgResponse(glitchSvg());
		}

		try {
			const user = await checkGitHubUser(slug);
			if (user === "missing") {
				return svgResponse(errorSvg("Error: GitHub user not found"), 404);
			}
			if (user === "unavailable") {
				return svgResponse(errorSvg("Error: GitHub is unavailable, try again later"), 503);
			}

			// One atomic statement: create the row on first view, otherwise add one.
			const row = await env.DB.prepare(
				`INSERT INTO views (slug, count) VALUES (?1, 1)
				 ON CONFLICT (slug) DO UPDATE SET count = count + 1
				 RETURNING count`,
			)
				.bind(slug)
				.first<{ count: number }>();

			return svgResponse(terminalSvg(row?.count ?? 1));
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
