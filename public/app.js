// giews landing page: looks up a GitHub user's view count without adding a view.
const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toLocaleString("en-US");
const SVG = "http://www.w3.org/2000/svg";
const DEFAULT_USER = "xkaper001";
const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const host = ["localhost", "127.0.0.1"].includes(location.hostname)
	? "https://giews.xkaper.dev"
	: location.origin;

let data = null;
let range = 30;
let needleTurn = 0;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const nextFrame = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

// Counts a number up from where it was, for a little life on each lookup.
function countUp(node, value, format = fmt) {
	const from = Number(node.dataset.value ?? 0);
	node.dataset.value = String(value);
	if (calm.matches || from === value) {
		node.textContent = format(value);
		return;
	}
	const startedAt = performance.now();
	const duration = 900;
	const tick = (now) => {
		const t = Math.min((now - startedAt) / duration, 1);
		const eased = 1 - (1 - t) ** 3;
		node.textContent = format(Math.round(from + (value - from) * eased));
		if (t < 1 && node.dataset.value === String(value)) requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}

function el(tag, attrs = {}, text) {
	const node = document.createElementNS(SVG, tag);
	for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
	if (text !== undefined) node.textContent = text;
	return node;
}

function shortDate(day) {
	return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
}

// Milestones: 10, 25, 50, 100, 250, 500, 1,000, 2,500 …
function milestones(total) {
	let prev = 0;
	for (let base = 10; ; base *= 10) {
		for (const step of [1, 2.5, 5]) {
			const goal = base * step;
			if (goal > total) return { prev, goal };
			prev = goal;
		}
	}
}

function drawGauge(total) {
	const svg = $("gauge");
	svg.replaceChildren();
	const { prev, goal } = milestones(total);
	const fraction = Math.min(total / goal, 1);
	const cx = 200;
	const cy = 200;
	const start = 210;
	const sweep = 240;
	const count = 61;
	const point = (angle, r) => {
		const rad = (angle * Math.PI) / 180;
		return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
	};

	const lit = [];
	for (let i = 0; i < count; i++) {
		const t = i / (count - 1);
		const angle = start - sweep * t;
		const long = i % 5 === 0;
		const [x1, y1] = point(angle, long ? 150 : 156);
		const [x2, y2] = point(angle, 176);
		const line = el("line", { x1, y1, x2, y2, class: "tick", style: `--d: ${i * 14}ms` });
		if (t <= fraction && total > 0) lit.push(line);
		svg.append(line);
	}
	for (let i = 0; i <= 4; i++) {
		const t = i / 4;
		const [x, y] = point(start - sweep * t, 128);
		svg.append(
			el(
				"text",
				{ x, y: y + 4, "text-anchor": "middle", class: "scale" },
				fmt(Math.round(goal * t)),
			),
		);
	}
	// The needle is drawn at zero and turned into place, so it sweeps on each lookup.
	const [nx1, ny1] = point(start, 112);
	const [nx2, ny2] = point(start, 180);
	const needle = el("g", { class: "needle-group" });
	needle.style.transform = `rotate(${needleTurn}deg)`;
	needle.append(
		el("line", { x1: nx1, y1: ny1, x2: nx2, y2: ny2, class: "needle" }),
		el("circle", { cx: nx2, cy: ny2, r: 5, fill: "#1c1714" }),
	);
	svg.append(needle);
	needleTurn = sweep * fraction;
	nextFrame(() => {
		needle.style.transform = `rotate(${needleTurn}deg)`;
		for (const line of lit) line.classList.add("on");
	});
	return { prev, goal };
}

function drawSpark(days, animate = true) {
	const svg = $("spark");
	svg.replaceChildren();
	svg.classList.toggle("still", !animate);
	// Size the drawing to the element so dots stay round at any width.
	const width = svg.clientWidth || 260;
	svg.setAttribute("viewBox", `0 0 ${width} 60`);
	const max = Math.max(1, ...days.map((d) => d.views));
	const pts = days.map((d, i) => [
		(i / (days.length - 1)) * (width - 12) + 6,
		52 - (d.views / max) * 42,
	]);
	for (const [x] of pts) {
		svg.append(
			el("line", {
				x1: x,
				y1: 18,
				x2: x,
				y2: 56,
				stroke: "rgb(255 247 240 / 25%)",
				"stroke-width": 1,
			}),
		);
	}
	svg.append(
		el("polyline", {
			points: pts.map((p) => p.join(",")).join(" "),
			fill: "none",
			stroke: "#fff7f0",
			"stroke-width": 2,
			"stroke-linejoin": "round",
		}),
	);
	const [lx, ly] = pts[pts.length - 1];
	svg.append(
		el("circle", {
			cx: lx,
			cy: ly,
			r: 5,
			fill: "#fff7f0",
			stroke: "rgb(255 255 255 / 40%)",
			"stroke-width": 4,
		}),
	);
}

function drawBars(days) {
	const max = Math.max(1, ...days.map((d) => d.views));
	$("bars").replaceChildren(
		...days.map((d) => {
			const bar = document.createElement("span");
			bar.style.height = "0%";
			nextFrame(() => (bar.style.height = `${Math.max(5, (d.views / max) * 100)}%`));
			bar.title = `${shortDate(d.day)}: ${fmt(d.views)}`;
			if (d.views === 0) bar.className = "is-zero";
			return bar;
		}),
	);
}

function drawDots(total, prev, goal) {
	const count = 40;
	const filled = Math.round(((total - prev) / (goal - prev)) * count);
	$("dots").replaceChildren(
		...Array.from({ length: count }, (_, i) => {
			const dot = document.createElement("span");
			dot.style.setProperty("--d", `${i * 18}ms`);
			if (i < filled) nextFrame(() => (dot.className = i === filled - 1 ? "on edge" : "on"));
			return dot;
		}),
	);
}

function drawChart(animate = true) {
	const svg = $("chart");
	svg.replaceChildren();
	svg.classList.toggle("still", !animate);
	const axis = $("axis");
	axis.replaceChildren();
	if (!data) return;

	const days = data.history.slice(-range);
	const width = svg.clientWidth || 1200;
	svg.setAttribute("viewBox", `0 0 ${width} 230`);
	const top = 40;
	const base = 200;
	const max = Math.max(...days.map((d) => d.views));
	const step = width / days.length;
	const x = (i) => step * i + step / 2;
	const y = (v) => base - (max ? (v / max) * (base - top) : 0);

	for (let i = 0; i < days.length; i++) {
		svg.append(el("line", { x1: x(i), y1: 0, x2: x(i), y2: 230, class: "grid-line" }));
	}

	if (max === 0) {
		svg.append(
			el(
				"text",
				{ x: width / 2, y: 120, "text-anchor": "middle", class: "empty" },
				"No daily views in this range yet.",
			),
		);
	} else {
		const peak = days.reduce((best, d, i) => (d.views > days[best].views ? i : best), 0);
		days.forEach((d, i) => {
			// Stagger over the whole range so 7, 30 and 90 days all take about as long.
			const style = `--d: ${Math.round((i / days.length) * 40)}`;
			svg.append(
				el("line", { x1: x(i), y1: base + 22, x2: x(i), y2: y(d.views), class: "stem", style }),
			);
			const cls = i === peak ? "pt peak" : d.views === 0 ? "pt zero" : "pt";
			svg.append(
				el("circle", { cx: x(i), cy: y(d.views), r: i === peak ? 6 : 4.5, class: cls, style }),
			);
		});
		const label = (i, text, peakStyle) => {
			const style = `--d: ${Math.round((i / days.length) * 40)}`;
			const w = text.length * 7.4 + 20;
			const lx = Math.min(Math.max(x(i) - w / 2, 2), width - w - 2);
			const ly = y(days[i].views) - 40;
			svg.append(
				el("rect", {
					x: lx,
					y: ly,
					width: w,
					height: 24,
					rx: 12,
					class: peakStyle ? "label-bg peak" : "label-bg",
					style,
				}),
			);
			svg.append(
				el(
					"text",
					{ x: lx + w / 2, y: ly + 16.5, "text-anchor": "middle", class: "label", style },
					text,
				),
			);
		};
		const last = days.length - 1;
		if (peak !== last) label(peak, `${fmt(days[peak].views)} peak`, true);
		label(last, `${fmt(days[last].views)} today`, peak === last);
	}

	const marks = 6;
	for (let i = 0; i < marks; i++) {
		const index = Math.round((i / (marks - 1)) * (days.length - 1));
		const span = document.createElement("span");
		span.textContent = index === days.length - 1 ? "Today" : shortDate(days[index].day);
		axis.append(span);
	}
}

// Badge templates. The "Your badge" card cycles through them every few seconds
// until one is picked in the header, and the Markdown always matches the badge shown.
const STYLES = ["terminal", "glitch", "flat", "sunset", "minimal"];
const CYCLE_MS = 3500;
const chips = [...document.querySelectorAll(".templates button")];
let badgeUser = null;
let shown = "terminal";
let picked = null;
let cycleTimer = null;
let swapTimer = null;
let paused = false;

$("badge-steps").replaceChildren(...STYLES.map(() => document.createElement("span")));

function badgePath(user, style) {
	return style === "terminal" ? user : `${user}/${style}`;
}

function showStyle(style, animate = true) {
	shown = style;
	const label = chips.find((chip) => chip.dataset.style === style).textContent;
	$("badge-style").textContent = label;
	for (const chip of chips) chip.classList.toggle("is-current", chip.dataset.style === style);
	[...$("badge-steps").children].forEach((dot, i) =>
		dot.classList.toggle("on", STYLES[i] === style),
	);
	if (!badgeUser) return;
	const user = encodeURIComponent(badgeUser);
	$("snippet").textContent = `![Profile views](${host}/${badgePath(badgeUser, style)})`;
	const img = $("badge-img");
	const swap = () => {
		img.src = `/api/badge/${user}/${style}`;
		img.alt = `${label} style badge for @${badgeUser}`;
		$("badge-preview").classList.toggle("is-dark", style === "glitch");
	};
	clearTimeout(swapTimer);
	if (!animate || calm.matches) {
		img.classList.remove("is-out");
		swap();
		return;
	}
	img.classList.add("is-out");
	swapTimer = setTimeout(() => {
		swap();
		img.addEventListener("load", () => img.classList.remove("is-out"), { once: true });
		img.addEventListener("error", () => img.classList.remove("is-out"), { once: true });
	}, 280);
}

function scheduleCycle() {
	clearTimeout(cycleTimer);
	if (picked || paused || calm.matches || document.hidden || !badgeUser) return;
	cycleTimer = setTimeout(() => {
		showStyle(STYLES[(STYLES.indexOf(shown) + 1) % STYLES.length]);
		scheduleCycle();
	}, CYCLE_MS);
}

function setBadgeUser(username) {
	badgeUser = username;
	// Warm the cache so each template appears without a gap.
	for (const style of STYLES)
		new Image().src = `/api/badge/${encodeURIComponent(username)}/${style}`;
	showStyle(picked ?? shown, false);
	scheduleCycle();
}

for (const chip of chips) {
	chip.setAttribute("aria-pressed", "false");
	chip.addEventListener("click", () => {
		const style = chip.dataset.style;
		// Picking the chosen template again lets the badge cycle once more.
		picked = picked === style ? null : style;
		for (const other of chips)
			other.setAttribute("aria-pressed", String(other.dataset.style === picked));
		if (style !== shown) showStyle(style);
		scheduleCycle();
	});
}

const badgeCard = $("badge");
for (const [event, value] of [
	["pointerenter", true],
	["pointerleave", false],
	["focusin", true],
	["focusout", false],
]) {
	badgeCard.addEventListener(event, () => {
		paused = value;
		scheduleCycle();
	});
}
document.addEventListener("visibilitychange", scheduleCycle);
showStyle(shown, false);
calm.addEventListener("change", scheduleCycle);

function render() {
	const { username, views, history, trackedSince } = data;
	const tracked = trackedSince ? history.filter((d) => d.day >= trackedSince) : [];
	const today = history[history.length - 1];
	const week = history.slice(-7);
	const weekTotal = week.reduce((sum, d) => sum + d.views, 0);
	const best = history.reduce((b, d) => (d.views > b.views ? d : b), history[0]);

	$("sub").innerHTML = "";
	const name = document.createElement("b");
	name.textContent = `@${username}`;
	$("sub").append(name, ` · ${fmt(views)} total views · read just now`);

	const total = $("total");
	countUp(total, views);
	total.classList.toggle("is-long", fmt(views).length > 5);
	$("gauge-note").textContent = today.views ? `+${fmt(today.views)} today` : "No views yet today";

	const { prev, goal } = drawGauge(views);
	countUp($("goal"), goal);
	$("goal-left").textContent = `${fmt(goal - views)} to go`;
	$("goal-pct").textContent = `${Math.floor((views / goal) * 100)}% there`;
	$("goal-prev").textContent = prev ? `from ${fmt(prev)}` : "first milestone";
	drawDots(views, prev, goal);

	countUp($("today"), today.views);
	drawSpark(history.slice(-14));
	const sparkMax = Math.max(...history.slice(-14).map((d) => d.views));
	$("spark-note").textContent = sparkMax ? `best ${fmt(sparkMax)}` : "";

	countUp($("week"), weekTotal);
	drawBars(week);
	$("week-range").textContent = `${shortDate(week[0].day)} – ${shortDate(week[6].day)}`;
	$("week-avg").textContent = `${(weekTotal / 7).toFixed(1)} a day`;

	$("best").textContent = best.views ? `${fmt(best.views)} · ${shortDate(best.day)}` : "–";
	$("avg").textContent = tracked.length
		? (tracked.reduce((sum, d) => sum + d.views, 0) / tracked.length).toFixed(1)
		: "–";
	$("since").textContent = trackedSince ? shortDate(trackedSince) : "Not yet";
	$("history-note").textContent = trackedSince
		? `Daily counts since ${shortDate(trackedSince)}`
		: "Daily counts start with the next view";

	const avatar = $("avatar");
	avatar.src = `https://github.com/${encodeURIComponent(username)}.png?size=96`;
	avatar.alt = `@${username}`;
	avatar.hidden = false;

	$("badge-open").href = `https://github.com/${encodeURIComponent(username)}`;
	$("badge-open").setAttribute("aria-label", `Open @${username} on GitHub`);

	setBadgeUser(username);
	drawChart();
}

async function lookup(raw) {
	const username = raw.trim().replace(/^@/, "");
	$("status").textContent = "";
	if (!USERNAME.test(username)) {
		$("status").textContent = "That isn't a valid GitHub username.";
		return;
	}
	$("username").value = username;
	document.body.setAttribute("aria-busy", "true");
	try {
		const response = await fetch(`/api/views/${encodeURIComponent(username)}`);
		const body = await response.json();
		if (!response.ok) {
			$("status").textContent = body.message ?? "Something went wrong.";
			return;
		}
		data = body;
		const url = new URL(location.href);
		url.searchParams.set("u", body.username);
		history.replaceState(null, "", url);
		render();
	} catch {
		$("status").textContent = "Couldn't reach giews. Check your connection and try again.";
	} finally {
		document.body.removeAttribute("aria-busy");
	}
}

$("search").addEventListener("submit", (event) => {
	event.preventDefault();
	void lookup($("username").value);
});

for (const button of document.querySelectorAll(".ranges button")) {
	button.addEventListener("click", () => {
		range = Number(button.dataset.days);
		for (const other of document.querySelectorAll(".ranges button"))
			other.classList.toggle("is-active", other === button);
		drawChart();
	});
}

const copyTimers = new WeakMap();

async function copy(text, button, done) {
	try {
		await navigator.clipboard.writeText(text);
		const before = button.dataset.label ?? button.textContent;
		button.dataset.label = before;
		button.classList.add("is-done");
		if (done) button.textContent = done;
		clearTimeout(copyTimers.get(button));
		copyTimers.set(
			button,
			setTimeout(() => {
				button.classList.remove("is-done");
				if (done) button.textContent = before;
			}, 1500),
		);
	} catch {
		$("status").textContent = "Copying didn't work here. Select the text and copy it instead.";
	}
}

$("copy").addEventListener("click", () => void copy($("snippet").textContent, $("copy"), "Copied"));
$("share").addEventListener("click", () => void copy(location.href, $("share")));

let resizeTimer;
addEventListener("resize", () => {
	clearTimeout(resizeTimer);
	resizeTimer = setTimeout(() => {
		if (!data) return;
		drawSpark(data.history.slice(-14), false);
		drawChart(false);
	}, 150);
});

// Fade sections in as they come into view. Once shown, the reveal class is dropped
// so its staggered timing doesn't slow down hover effects later.
const reveals = document.querySelectorAll(".reveal");
for (const node of reveals) {
	node.addEventListener("transitionend", function done(event) {
		if (event.target !== node || event.propertyName !== "opacity") return;
		node.classList.remove("reveal", "is-in");
		node.removeEventListener("transitionend", done);
	});
}
if ("IntersectionObserver" in window && !calm.matches) {
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add("is-in");
				observer.unobserve(entry.target);
			}
		},
		{ threshold: 0.12 },
	);
	for (const node of reveals) observer.observe(node);
} else {
	for (const node of reveals) node.classList.remove("reveal");
}

// Show the repo's star count beside the Star button when GitHub answers.
async function loadStars() {
	try {
		const response = await fetch("https://api.github.com/repos/xkaper001/giews");
		if (!response.ok) return;
		const { stargazers_count: stars } = await response.json();
		if (typeof stars !== "number") return;
		$("stars").textContent = fmt(stars);
		$("stars").hidden = false;
	} catch {
		// The button still works without a count.
	}
}
void loadStars();

drawGauge(0);
void lookup(new URLSearchParams(location.search).get("u") ?? DEFAULT_USER);
