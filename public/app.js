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

	for (let i = 0; i < count; i++) {
		const t = i / (count - 1);
		const angle = start - sweep * t;
		const long = i % 5 === 0;
		const [x1, y1] = point(angle, long ? 150 : 156);
		const [x2, y2] = point(angle, 176);
		svg.append(
			el("line", { x1, y1, x2, y2, class: t <= fraction && total > 0 ? "tick on" : "tick" }),
		);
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
	const angle = start - sweep * fraction;
	const [nx1, ny1] = point(angle, 112);
	const [nx2, ny2] = point(angle, 180);
	svg.append(el("line", { x1: nx1, y1: ny1, x2: nx2, y2: ny2, class: "needle" }));
	svg.append(el("circle", { cx: nx2, cy: ny2, r: 5, fill: "#1c1714" }));
	return { prev, goal };
}

function drawSpark(days) {
	const svg = $("spark");
	svg.replaceChildren();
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
			bar.style.height = `${Math.max(5, (d.views / max) * 100)}%`;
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
			if (i < filled) dot.className = i === filled - 1 ? "on edge" : "on";
			return dot;
		}),
	);
}

function drawChart() {
	const svg = $("chart");
	svg.replaceChildren();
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
			svg.append(el("line", { x1: x(i), y1: base + 22, x2: x(i), y2: y(d.views), class: "stem" }));
			const cls = i === peak ? "pt peak" : d.views === 0 ? "pt zero" : "pt";
			svg.append(el("circle", { cx: x(i), cy: y(d.views), r: i === peak ? 6 : 4.5, class: cls }));
		});
		const label = (i, text, peakStyle) => {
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
				}),
			);
			svg.append(
				el("text", { x: lx + w / 2, y: ly + 16.5, "text-anchor": "middle", class: "label" }, text),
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
	total.textContent = fmt(views);
	total.classList.toggle("is-long", fmt(views).length > 5);
	$("gauge-note").textContent = today.views ? `+${fmt(today.views)} today` : "No views yet today";

	const { prev, goal } = drawGauge(views);
	$("goal").textContent = fmt(goal);
	$("goal-left").textContent = `${fmt(goal - views)} to go`;
	$("goal-pct").textContent = `${Math.floor((views / goal) * 100)}% there`;
	$("goal-prev").textContent = prev ? `from ${fmt(prev)}` : "first milestone";
	drawDots(views, prev, goal);

	$("today").textContent = fmt(today.views);
	drawSpark(history.slice(-14));
	const sparkMax = Math.max(...history.slice(-14).map((d) => d.views));
	$("spark-note").textContent = sparkMax ? `best ${fmt(sparkMax)}` : "";

	$("week").textContent = fmt(weekTotal);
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

	$("badge-img").src = `/api/badge/${encodeURIComponent(username)}`;
	$("badge-open").href = `https://github.com/${encodeURIComponent(username)}`;
	$("badge-open").setAttribute("aria-label", `Open @${username} on GitHub`);
	$("snippet").textContent = `![Profile views](${host}/${username})`;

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

async function copy(text, button, done) {
	try {
		await navigator.clipboard.writeText(text);
		const before = button.textContent;
		if (done) {
			button.textContent = done;
			setTimeout(() => (button.textContent = before), 1500);
		}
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
		drawSpark(data.history.slice(-14));
		drawChart();
	}, 150);
});

drawGauge(0);
void lookup(new URLSearchParams(location.search).get("u") ?? DEFAULT_USER);
