import { env } from "cloudflare:workers";
import { errorSvg, glitchSvg, svgResponse, terminalSvg } from "./svg.ts";

const MAX_SLUG_LENGTH = 100;

export default {
	async fetch(request): Promise<Response> {
		if (request.method !== "GET" && request.method !== "HEAD") {
			return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
		}

		const url = new URL(request.url);
		const [slug, style = "terminal"] = url.pathname.split("/").filter(Boolean).map(safeDecode);

		if (!slug || slug.length > MAX_SLUG_LENGTH) {
			return svgResponse(errorSvg("Error: Invalid Path. Usage: /:slug/:style"), 400);
		}

		// A HEAD request (for example from a link checker) must not count as a view.
		if (request.method === "HEAD") {
			return svgResponse(null);
		}

		if (style === "glitch") {
			return svgResponse(glitchSvg());
		}

		try {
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
