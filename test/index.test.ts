import { env, exports } from "cloudflare:workers";
import { beforeAll, expect, it } from "vite-plus/test";

beforeAll(async () => {
	await env.DB.prepare(
		"CREATE TABLE IF NOT EXISTS views (slug TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL DEFAULT 0)",
	).run();
});

it("counts each view of a slug", async () => {
	const first = await exports.default.fetch("https://giews.xkaper.dev/tester/terminal");
	expect(first.status).toBe(200);
	expect(first.headers.get("Content-Type")).toBe("image/svg+xml");
	const firstSvg = await first.text();
	expect(firstSvg).toContain(">1</tspan>");

	const second = await exports.default.fetch("https://giews.xkaper.dev/tester");
	expect(await second.text()).toContain(">2</tspan>");

	const row = await env.DB.prepare("SELECT count FROM views WHERE slug = ?")
		.bind("tester")
		.first<{ count: number }>();
	expect(row?.count).toBe(2);
});

it("rejects a request without a slug", async () => {
	const response = await exports.default.fetch("https://giews.xkaper.dev/");
	expect(response.status).toBe(400);
});

it("serves the glitch placeholder without counting", async () => {
	const response = await exports.default.fetch("https://giews.xkaper.dev/glitchy/glitch");
	expect(await response.text()).toContain("Glitch style coming soon");
	const row = await env.DB.prepare("SELECT count FROM views WHERE slug = ?")
		.bind("glitchy")
		.first();
	expect(row).toBeNull();
});

it("does not count a HEAD request", async () => {
	const response = await exports.default.fetch("https://giews.xkaper.dev/headcheck", {
		method: "HEAD",
	});
	expect(response.status).toBe(200);
	const row = await env.DB.prepare("SELECT count FROM views WHERE slug = ?")
		.bind("headcheck")
		.first();
	expect(row).toBeNull();
});
