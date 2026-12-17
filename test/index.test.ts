import { env, exports } from "cloudflare:workers";
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test";
import { TEMPLATES } from "../src/badges.ts";

// Usernames the mocked GitHub API knows about.
const knownUsers = new Set([
	"tester",
	"headcheck",
	"glitchy",
	"mixedcase",
	"cacheduser",
	"looker",
	"newbie",
]);

let githubCalls: string[] = [];
let githubDown = false;

beforeAll(async () => {
	await env.DB.batch([
		env.DB.prepare(
			"CREATE TABLE IF NOT EXISTS views (slug TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL DEFAULT 0)",
		),
		env.DB.prepare(
			"CREATE TABLE IF NOT EXISTS github_users (login TEXT PRIMARY KEY NOT NULL, found INTEGER NOT NULL, checked_at INTEGER NOT NULL)",
		),
		env.DB.prepare(
			"CREATE TABLE IF NOT EXISTS daily_views (slug TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (slug, day))",
		),
	]);

	vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
		const url = new URL(input instanceof Request ? input.url : String(input));
		if (url.hostname !== "api.github.com") throw new Error(`Unexpected fetch to ${url.href}`);
		const login = decodeURIComponent(url.pathname.replace("/users/", ""));
		githubCalls.push(login);
		if (githubDown) {
			return new Response("rate limited", {
				status: 403,
				headers: { "x-ratelimit-remaining": "0" },
			});
		}
		return new Response("{}", { status: knownUsers.has(login.toLowerCase()) ? 200 : 404 });
	});
});

afterEach(() => {
	githubCalls = [];
	githubDown = false;
});

function view(path: string, init?: RequestInit) {
	return exports.default.fetch(`https://giews.xkaper.dev${path}`, init);
}

async function countFor(slug: string) {
	const row = await env.DB.prepare("SELECT count FROM views WHERE slug = ?")
		.bind(slug)
		.first<{ count: number }>();
	return row?.count ?? null;
}

it("counts each view of a real GitHub user and asks GitHub only once", async () => {
	const first = await view("/tester/terminal");
	expect(first.status).toBe(200);
	expect(first.headers.get("Content-Type")).toBe("image/svg+xml");
	expect(await first.text()).toContain(">1</tspan>");

	const second = await view("/tester");
	expect(await second.text()).toContain(">2</tspan>");

	expect(await countFor("tester")).toBe(2);
	expect(githubCalls).toEqual(["tester"]);
});

it("treats usernames as case-insensitive", async () => {
	await view("/MixedCase/terminal");
	await view("/mixedcase/terminal");
	expect(await countFor("mixedcase")).toBe(2);
});

it("rejects a request without a username", async () => {
	const response = await view("/");
	expect(response.status).toBe(400);
});

it.each(["-leading", "trailing-", "double--hyphen", "has_underscore", "dot.name", "a".repeat(40)])(
	"rejects %s without calling GitHub or counting",
	async (slug) => {
		const response = await view(`/${slug}/terminal`);
		expect(response.status).toBe(400);
		expect(await response.text()).toContain("Not a valid GitHub username");
		expect(githubCalls).toEqual([]);
		expect(await countFor(slug.toLowerCase())).toBeNull();
	},
);

it("does not count a user GitHub doesn't know, and caches the miss", async () => {
	const first = await view("/no-such-user/terminal");
	expect(first.status).toBe(404);
	expect(await first.text()).toContain("GitHub user not found");
	expect(await countFor("no-such-user")).toBeNull();

	await view("/no-such-user/terminal");
	expect(githubCalls).toEqual(["no-such-user"]);
});

it("does not count or cache anything while GitHub is unavailable", async () => {
	githubDown = true;
	const response = await view("/brandnew/terminal");
	expect(response.status).toBe(503);
	expect(await countFor("brandnew")).toBeNull();
	const cached = await env.DB.prepare("SELECT * FROM github_users WHERE login = ?")
		.bind("brandnew")
		.first();
	expect(cached).toBeNull();
});

it("keeps counting a known user from a stale cache while GitHub is unavailable", async () => {
	const longAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
	await env.DB.prepare("INSERT INTO github_users (login, found, checked_at) VALUES (?, 1, ?)")
		.bind("cacheduser", longAgo)
		.run();

	githubDown = true;
	const response = await view("/cacheduser/terminal");
	expect(response.status).toBe(200);
	expect(await countFor("cacheduser")).toBe(1);
	expect(githubCalls).toEqual(["cacheduser"]);
});

it.each([
	["glitch", "<style>"],
	["flat", "<title>profile views: "],
	["sunset", "#f0a03f"],
	["minimal", "Profile views"],
	["Terminal", "#00FF13"],
	["no-such-style", "#00FF13"],
])("serves the %s style and counts the view", async (style, marker) => {
	const response = await view(`/glitchy/${style}`);
	expect(response.status).toBe(200);
	expect(await response.text()).toContain(marker);
	expect(await countFor("glitchy")).toBeGreaterThan(0);
});

it("keeps the default badge identical for /:username and /:username/terminal", async () => {
	const plain = (await (await view("/api/badge/tester")).text()).trim();
	const terminal = (await (await view("/api/badge/tester/terminal")).text()).trim();
	expect(plain).toBe(terminal);
});

it("does not count a HEAD request", async () => {
	const response = await view("/headcheck", { method: "HEAD" });
	expect(response.status).toBe(200);
	expect(await countFor("headcheck")).toBeNull();
});

it("adds each view to today's daily count", async () => {
	await view("/tester/terminal");
	const today = new Date().toISOString().slice(0, 10);
	const row = await env.DB.prepare("SELECT count FROM daily_views WHERE slug = ? AND day = ?")
		.bind("tester", today)
		.first<{ count: number }>();
	expect(row?.count).toBe(await countFor("tester"));
});

it("looks up views and history without adding a view", async () => {
	await view("/looker");
	await view("/looker");

	const response = await view("/api/views/Looker");
	expect(response.status).toBe(200);
	const body = await response.json<{
		username: string;
		views: number;
		trackedSince: string | null;
		history: { day: string; views: number }[];
	}>();
	expect(body.username).toBe("looker");
	expect(body.views).toBe(2);
	expect(body.history).toHaveLength(90);
	expect(body.history.at(-1)).toEqual({ day: new Date().toISOString().slice(0, 10), views: 2 });
	expect(body.trackedSince).toBe(body.history.at(-1)?.day);

	const badge = await view("/api/badge/looker");
	expect(await badge.text()).toContain(">2</tspan>");
	expect(await countFor("looker")).toBe(2);
});

it("answers a real user with no views yet with zero", async () => {
	const response = await view("/api/views/newbie");
	expect(response.status).toBe(200);
	const body = await response.json<{ views: number; trackedSince: string | null }>();
	expect(body.views).toBe(0);
	expect(body.trackedSince).toBeNull();
	expect(await countFor("newbie")).toBeNull();
});

it("applies the same checks to the lookup", async () => {
	expect((await view("/api/views/bad--name")).status).toBe(400);
	expect((await view("/api/views/no-such-user")).status).toBe(404);
	githubDown = true;
	expect((await view("/api/views/brandnew2")).status).toBe(503);
	expect((await view("/api/unknown")).status).toBe(404);
});

// A small well-formedness check: tags nest and close, attributes are quoted
// and every & starts an entity. Enough to catch a broken template.
function expectWellFormedSvg(svg: string) {
	// The terminal badge keeps its original XML declaration.
	const doc = svg.trim().replace(/^<\?xml [^?]*\?>\s*/, "");
	expect(doc).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
	expect(doc).not.toMatch(/undefined|NaN|Infinity/);
	expect(doc).not.toMatch(/&(?!(?:amp|lt|gt|quot|apos|#\d+);)/);
	const body = doc.replace(/<style>[\s\S]*?<\/style>/g, "<style></style>");
	const stack: string[] = [];
	for (const [, close, name, attrs, selfClose] of body.matchAll(
		/<(\/?)([a-zA-Z][\w:-]*)([^<>]*?)(\/?)>/g,
	)) {
		expect((attrs?.match(/"/g) ?? []).length % 2).toBe(0);
		if (close) expect(stack.pop()).toBe(name);
		else if (!selfClose) stack.push(name!);
	}
	expect(stack).toEqual([]);
	expect(body.replace(/<[^<>]*>/g, "")).not.toMatch(/[<>]/);
}

it("has around a hundred templates with unique, URL-safe names", () => {
	expect(TEMPLATES.length).toBeGreaterThanOrEqual(100);
	const names = TEMPLATES.map((t) => t.name);
	expect(new Set(names).size).toBe(names.length);
	for (const name of names) expect(name).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
	expect(names.slice(0, 5)).toEqual(["terminal", "glitch", "flat", "sunset", "minimal"]);
});

it.each(TEMPLATES.map((t) => t.name))("renders the %s template as valid SVG", (name) => {
	const template = TEMPLATES.find((t) => t.name === name)!;
	for (const count of [0, 7, 1234, 1234567, 999999999]) {
		const svg = template.render(count);
		expectWellFormedSvg(svg);
		expect(svg).toMatch(/<title>[^<]+<\/title>/);
	}
});

it("serves a themed template on the badge URL and counts the view", async () => {
	const before = (await countFor("glitchy")) ?? 0;
	const response = await view("/glitchy/neon-grape");
	expect(response.status).toBe(200);
	expect(await response.text()).toContain("#b48cff");
	expect(await countFor("glitchy")).toBe(before + 1);
});

it("previews a template with a sample number, without counting or asking GitHub", async () => {
	const response = await view("/api/preview/segment-mint?n=42");
	expect(response.status).toBe(200);
	expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
	expect(response.headers.get("Cache-Control")).toContain("max-age=86400");
	expect(await response.text()).toContain("42 profile views");
	expect(githubCalls).toEqual([]);

	expect(await (await view("/api/preview/pill-ocean?n=nope")).text()).toContain(
		"1,234 profile views",
	);
	expect(await (await view("/api/preview/no-such-template")).text()).toContain("#00FF13");
});

it("lists every template for the templates page", async () => {
	const response = await view("/api/templates");
	expect(response.status).toBe(200);
	const body = await response.json<{
		count: number;
		templates: { name: string; featured: boolean }[];
	}>();
	expect(body.count).toBe(TEMPLATES.length);
	expect(body.templates.map((t) => t.name)).toEqual(TEMPLATES.map((t) => t.name));
	expect(body.templates.filter((t) => t.featured).length).toBe(10);
});

it("never counts the templates page's address as a username", async () => {
	const response = await view("/-/templates");
	expect(response.status).toBe(400);
	expect(await countFor("-")).toBeNull();
	expect(githubCalls).toEqual([]);
});
