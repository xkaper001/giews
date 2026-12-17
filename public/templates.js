// giews templates page: every badge template, with a preview and its Markdown.
import {
	$,
	DEFAULT_USER,
	USERNAME,
	badgePath,
	calm,
	copy,
	fmt,
	host,
	loadStars,
	loadTemplates,
	revealOnScroll,
} from "./common.js";

const SAMPLE = 1234;
let templates = [];
let user = DEFAULT_USER;
let count = SAMPLE;
let category = "All";

// The colours someone changed on a card, by template name: slot -> "rrggbb".
const custom = new Map();

/** Only the colours that differ from the template's own, as URL parameters. */
function colorQuery(name) {
	const changed = custom.get(name);
	if (!changed) return "";
	return new URLSearchParams(Object.entries(changed)).toString();
}

function snippet(name) {
	const query = colorQuery(name);
	return `![Profile views](${host}/${badgePath(user, name)}${query ? `?${query}` : ""})`;
}

// Previews are drawn by /api/preview, which reads and counts nothing and is cached,
// and they load only as they scroll into view.
function previewUrl(name) {
	const query = colorQuery(name);
	return `/api/preview/${name}?n=${count}${query ? `&${query}` : ""}`;
}

// The same test the Worker uses to pick a dark backdrop for a preview.
function luminance(hex) {
	const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isDark(template, values) {
	if (!custom.has(template.name)) return template.dark;
	if ("bg" in values) return luminance(values.bg) < 0.2;
	if ("fg" in values) return luminance(values.fg) > 0.6;
	return template.dark;
}

/** Colour pickers for each slot the template uses, and a reset. */
function colorPickers(template, update) {
	const group = document.createElement("div");
	group.className = "tp-colors";
	group.setAttribute("role", "group");
	group.setAttribute("aria-label", `${template.title} colours`);

	const reset = document.createElement("button");
	reset.type = "button";
	reset.className = "tp-reset";
	reset.textContent = "Reset";
	reset.hidden = true;

	const inputs = template.colors.map((slot) => {
		const label = document.createElement("label");
		label.className = "tp-swatch";
		label.title = slot.title;
		const input = document.createElement("input");
		input.type = "color";
		input.value = slot.default;
		input.dataset.slot = slot.slot;
		input.dataset.default = slot.default;
		const name = document.createElement("span");
		name.className = "visually-hidden";
		name.textContent = slot.title;
		label.append(input, name);
		label.style.setProperty("--swatch", slot.default);
		input.addEventListener("input", () => {
			label.style.setProperty("--swatch", input.value);
			changed();
		});
		group.append(label);
		return input;
	});

	function changed() {
		const values = {};
		for (const input of inputs)
			if (input.value.toLowerCase() !== input.dataset.default)
				values[input.dataset.slot] = input.value.slice(1).toLowerCase();
		if (Object.keys(values).length) custom.set(template.name, values);
		else custom.delete(template.name);
		reset.hidden = !custom.has(template.name);
		const all = Object.fromEntries(inputs.map((input) => [input.dataset.slot, input.value]));
		update(isDark(template, all));
	}

	reset.addEventListener("click", () => {
		for (const input of inputs) {
			input.value = input.dataset.default;
			input.parentElement.style.setProperty("--swatch", input.dataset.default);
		}
		changed();
	});

	group.append(reset);
	return group;
}

function card(template, index) {
	const article = document.createElement("article");
	article.className = "tp-card";
	article.dataset.name = template.name;
	article.dataset.category = template.category;
	article.dataset.search = `${template.name} ${template.title} ${template.category}`.toLowerCase();
	// A short stagger for the first screenful, so later cards don't wait.
	if (!calm.matches) article.style.setProperty("--i", String(Math.min(index, 11)));

	const head = document.createElement("div");
	head.className = "tp-card-head";
	const title = document.createElement("h2");
	title.textContent = template.title;
	const tag = document.createElement("span");
	tag.className = "tp-tag";
	tag.textContent = template.category;
	head.append(title, tag);

	const preview = document.createElement("div");
	preview.className = template.dark ? "tp-preview dark" : "tp-preview";
	const img = document.createElement("img");
	img.loading = "lazy";
	img.decoding = "async";
	img.alt = `${template.title} badge preview`;
	img.src = previewUrl(template.name);
	preview.append(img);

	const code = document.createElement("code");
	code.className = "tp-snippet";
	code.textContent = snippet(template.name);

	// The Markdown changes at once; the preview waits until the picker settles.
	let previewTimer;
	const colors = colorPickers(template, (dark) => {
		code.textContent = snippet(template.name);
		clearTimeout(previewTimer);
		previewTimer = setTimeout(() => {
			preview.classList.toggle("dark", dark);
			img.src = previewUrl(template.name);
		}, 180);
	});

	const button = document.createElement("button");
	button.type = "button";
	button.className = "tp-copy";
	button.textContent = "Copy Markdown";
	button.addEventListener("click", () => void copy(code.textContent, button, "Copied"));

	article.append(head, preview, colors, code, button);
	return article;
}

function drawFilters() {
	const counts = new Map([["All", templates.length]]);
	for (const t of templates) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
	$("filters").replaceChildren(
		...[...counts].map(([name, n]) => {
			const chip = document.createElement("button");
			chip.type = "button";
			chip.dataset.category = name;
			chip.setAttribute("aria-pressed", String(name === category));
			chip.append(name, " ");
			const small = document.createElement("small");
			small.textContent = String(n);
			chip.append(small);
			chip.addEventListener("click", () => {
				category = name;
				for (const other of $("filters").children)
					other.setAttribute("aria-pressed", String(other === chip));
				applyFilters();
			});
			return chip;
		}),
	);
}

function applyFilters() {
	const words = $("find").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
	let shownCount = 0;
	for (const node of $("grid").children) {
		const match =
			(category === "All" || node.dataset.category === category) &&
			words.every((word) => node.dataset.search.includes(word));
		node.hidden = !match;
		if (match) shownCount++;
	}
	$("empty").hidden = shownCount > 0;
	$("tp-count").textContent =
		shownCount === templates.length
			? `${templates.length} templates`
			: `Showing ${shownCount} of ${templates.length} templates`;
	const url = new URL(location.href);
	if (category === "All") url.searchParams.delete("style");
	else url.searchParams.set("style", category);
	const find = $("find").value.trim();
	if (find) url.searchParams.set("q", find);
	else url.searchParams.delete("q");
	history.replaceState(null, "", url);
}

function refreshCards() {
	for (const node of $("grid").children) {
		node.querySelector(".tp-snippet").textContent = snippet(node.dataset.name);
		node.querySelector("img").src = previewUrl(node.dataset.name);
	}
}

// The username changes the Markdown, and the previews show that user's real count.
async function useUser(raw) {
	const name = raw.trim().replace(/^@/, "");
	$("status").textContent = "";
	if (!USERNAME.test(name)) {
		$("status").textContent = "That isn't a valid GitHub username.";
		return;
	}
	$("username").value = name;
	user = name;
	$("dashboard-link").href = `/?u=${encodeURIComponent(name)}`;
	const url = new URL(location.href);
	url.searchParams.set("u", name);
	history.replaceState(null, "", url);
	try {
		const response = await fetch(`/api/views/${encodeURIComponent(name)}`);
		const body = await response.json();
		if (!response.ok) {
			$("status").textContent = body.message ?? "Something went wrong.";
			count = SAMPLE;
		} else {
			user = body.username;
			count = body.views;
			$("tp-sub").textContent =
				`Previews show @${user}'s ${fmt(count)} views. Every template counts the same views.`;
		}
	} catch {
		count = SAMPLE;
	}
	refreshCards();
}

$("search").addEventListener("submit", (event) => {
	event.preventDefault();
	void useUser($("username").value);
});

let findTimer;
$("find").addEventListener("input", () => {
	clearTimeout(findTimer);
	findTimer = setTimeout(applyFilters, 120);
});

async function start() {
	const params = new URLSearchParams(location.search);
	$("find").value = params.get("q") ?? "";
	try {
		templates = await loadTemplates();
	} catch {
		$("status").textContent = "Couldn't load the templates. Check your connection and reload.";
		return;
	}
	const wanted = params.get("style");
	if (wanted && templates.some((t) => t.category === wanted)) category = wanted;
	// Look the user up first, so each preview is requested once with the right count.
	await useUser(params.get("u") ?? DEFAULT_USER);
	drawFilters();
	$("grid").replaceChildren(...templates.map(card));
	applyFilters();
}

revealOnScroll();
void loadStars();
void start();
