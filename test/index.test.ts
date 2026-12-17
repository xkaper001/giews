import { env, exports } from "cloudflare:workers";
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test";

// Usernames the mocked GitHub API knows about.
const knownUsers = new Set(["tester", "headcheck", "glitchy", "mixedcase", "cacheduser"]);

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

it("serves the glitch placeholder without counting", async () => {
	const response = await view("/glitchy/glitch");
	expect(await response.text()).toContain("Glitch style coming soon");
	expect(await countFor("glitchy")).toBeNull();
});

it("does not count a HEAD request", async () => {
	const response = await view("/headcheck", { method: "HEAD" });
	expect(response.status).toBe(200);
	expect(await countFor("headcheck")).toBeNull();
});
