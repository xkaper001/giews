import {
	BASE,
	type Colors,
	SLOTS,
	type Slot,
	THEME_BY_NAME,
	type Theme,
	type Tone,
	colorsFromParams,
	themeColors,
} from "./colors.ts";
import { DESIGNS, type Design, compose, signature } from "./designs.ts";
import { LAYOUTS, eye } from "./layouts.ts";
import { terminalSvg } from "./svg.ts";
import { WIDGETS } from "./widgets.ts";

/**
 * Every badge template, by the path segment after the username:
 * /:username/:template. `terminal` is the default and is used for any name
 * not listed here, so existing badge URLs keep their look.
 */
export interface Template {
	/** URL name, for example `neon`. Never rename one: badges in READMEs use it. */
	name: string;
	title: string;
	category: string;
	/** Shown in the rotating badge on the landing page. */
	featured: boolean;
	tone: Tone;
	/** The template's own colours. */
	colors: Colors;
	/** Which parts each slot colours, from SLOTS; slots a template doesn't draw are left out. */
	slots: Slot[];
	/** Light on dark, so a preview should sit on a dark panel. */
	dark: boolean;
	/** What the design is made of: shape, digits, typeface, label, icon, decoration. */
	signature: string[];
	fromTheme(theme: Theme): Partial<Colors>;
	render(count: number, colors: Colors): string;
}

interface Entry {
	name: string;
	title: string;
	category: string;
	tone: Tone;
	colors: Partial<Colors>;
	signature: string[];
	/** Set when the colour test picks the wrong backdrop for the preview. */
	dark?: boolean;
	fromTheme?: (theme: Theme) => Partial<Colors>;
	render: (count: number, colors: Colors) => string;
}

const CLASSIC: Entry[] = [
	{
		name: "terminal",
		title: "Terminal",
		category: "Classic",
		tone: "dark",
		colors: { bg: "#000000", fg: "#00FF13" },
		signature: ["special:terminal", "special:terminal"],
		// Its black squares have gaps between them, so they read better on a light panel.
		dark: false,
		render: (n, c) => terminalSvg(n, c.bg, c.fg),
	},
	{
		name: "glitch",
		title: "Glitch",
		category: "Classic",
		tone: "dark",
		colors: {
			bg: "#0d0b12",
			fg: "#f4f1ff",
			accent: "#00e5ff",
			accent2: "#ff2bd6",
			label: "#8a7fa6",
		},
		signature: ["special:glitch", "special:glitch"],
		render: glitchSvg,
	},
	{
		name: "flat",
		title: "Flat",
		category: "Classic",
		tone: "solid",
		colors: { bg: "#3d3530", fg: "#fff", accent: "#f0662e" },
		signature: ["special:flat", "special:flat"],
		fromTheme: (t) => ({ bg: t.deep, accent: t.accent, fg: "#fff" }),
		render: flatSvg,
	},
	{
		name: "sunset",
		title: "Sunset",
		category: "Classic",
		tone: "solid",
		colors: {
			bg: "#8b4f68",
			accent: "#c4704d",
			accent2: "#f0a03f",
			fg: "#fff7f0",
			label: "#fff7f0",
		},
		signature: ["special:sunset", "special:sunset"],
		fromTheme: (t) => ({
			bg: t.deep,
			accent: t.accent,
			accent2: t.glow,
			fg: "#ffffff",
			label: "#ffffff",
		}),
		render: sunsetSvg,
	},
	{
		name: "minimal",
		title: "Minimal",
		category: "Classic",
		tone: "light",
		colors: { bg: "#fffdfb", fg: "#1c1714", accent: "#e6ddd3", label: "#6f655d" },
		signature: ["special:minimal", "special:minimal"],
		render: minimalSvg,
	},
];

// The landing page's "Your badge" card rotates through these.
const FEATURED = new Set([
	"terminal",
	"glitch",
	"sunset",
	"neon",
	"flip-clock",
	"dot-matrix",
	"confetti",
	"gauge",
	"sticker",
	"console",
]);

// The plain light, dark and solid palettes don't promise that text drawn on a
// filled part stands out from it, so two kinds of design adjust them: digits on
// filled cells (nixie tubes glow instead), and a label on its own panel.
function designTheme(design: Design): ((theme: Theme) => Partial<Colors>) | undefined {
	const solid = design.tone === "solid";
	const cell = design.digits.kind === "cells" ? design.digits.cell : null;
	const filledCells = cell !== null && cell !== "box" && cell !== "slot";
	const splitLabel = design.label?.pos === "split";
	if (!filledCells && !splitLabel) return undefined;
	return (t) => ({
		...themeColors(t, design.tone),
		...(splitLabel ? { accent: solid ? t.deep : t.accent, label: solid ? t.soft : "#ffffff" } : {}),
		...(filledCells
			? cell === "nixie"
				? { accent: "#120d0a", accent2: t.accent, fg: t.glow }
				: { accent: solid ? t.deep : t.accent, accent2: t.deep, fg: "#ffffff" }
			: {}),
	});
}

const ENTRIES: Entry[] = [
	...CLASSIC,
	...LAYOUTS.map((layout) => ({
		...layout,
		signature: [`special:${layout.name}`, `special:${layout.name}`],
	})),
	...DESIGNS.map((design) => ({
		name: design.name,
		title: design.title,
		category: design.category,
		tone: design.tone,
		colors: design.colors,
		signature: signature(design),
		fromTheme: designTheme(design),
		render: (count: number, colors: Colors) => compose(design, colors, count),
	})),
	...WIDGETS.map((widget) => ({
		...widget,
		signature: [`special:${widget.name}`, `special:${widget.name}`],
	})),
];

const grouped = (count: number) => count.toLocaleString("en-US");

// Render with a unique colour in each slot to see which slots a template draws.
const PROBE: Colors = {
	bg: "#a10001",
	fg: "#a10002",
	accent: "#a10003",
	accent2: "#a10004",
	label: "#a10005",
};

function luminance(hex: string): number {
	const value = hex.replace("#", "");
	const full =
		value.length === 3
			? Array.from(value)
					.map((ch) => ch + ch)
					.join("")
			: value.slice(0, 6);
	const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255);
	return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export const TEMPLATES: readonly Template[] = ENTRIES.map((entry) => {
	const probe = entry.render(1234567, PROBE);
	const slots = SLOTS.filter((slot) => probe.includes(PROBE[slot]));
	const colors = { ...BASE, ...entry.colors };
	// A badge with no background of its own sits on the page, so judge by its digits.
	const dark =
		entry.dark ?? (slots.includes("bg") ? luminance(colors.bg) < 0.2 : luminance(colors.fg) > 0.6);
	return {
		name: entry.name,
		title: entry.title,
		category: entry.category,
		featured: FEATURED.has(entry.name),
		tone: entry.tone,
		colors,
		slots,
		dark,
		signature: entry.signature,
		fromTheme: entry.fromTheme ?? ((theme: Theme) => themeColors(theme, entry.tone)),
		render: entry.render,
	};
});

const BY_NAME = new Map(TEMPLATES.map((template) => [template.name, template]));

// Before colours could be changed, each of these layouts came in twelve colour
// themes named `<layout>-<theme>`, like `neon-grape`. Those names still work.
const OLD_LAYOUTS = new Set([
	"flat",
	"pill",
	"outline",
	"gradient",
	"neon",
	"lcd",
	"odometer",
	"segment",
]);

export interface Badge {
	template: Template;
	colors: Colors;
}

/**
 * The template and colours for a badge URL: the path segment after the
 * username, and the query (?theme=grape&bg=000&fg=fff).
 */
export function resolveBadge(
	segment: string | undefined,
	params: URLSearchParams | null = null,
): Badge {
	const name = (segment ?? "").toLowerCase();
	let template = BY_NAME.get(name);
	let theme: Theme | undefined;
	if (!template) {
		const old = /^([a-z]+)-([a-z]+)$/.exec(name);
		if (old && OLD_LAYOUTS.has(old[1]!) && THEME_BY_NAME.has(old[2]!)) {
			template = BY_NAME.get(old[1]!);
			theme = THEME_BY_NAME.get(old[2]!);
		}
	}
	template ??= BY_NAME.get("terminal")!;
	const themeParam = params?.get("theme")?.toLowerCase();
	if (themeParam && THEME_BY_NAME.has(themeParam)) theme = THEME_BY_NAME.get(themeParam);

	const colors: Colors = { ...template.colors };
	if (theme) Object.assign(colors, template.fromTheme(theme));
	Object.assign(colors, colorsFromParams(params));
	return { template, colors };
}

export function renderBadge(badge: Badge, count: number): string {
	return badge.template.render(count, badge.colors);
}

/** Dark panel with digits that tear into cyan and magenta every few seconds. */
function glitchSvg(count: number, c: Colors): string {
	const digits = count.toString().padStart(6, "0");
	const width = digits.length * 19 + 96;
	const text = (fill: string, cls = "") =>
		`<text class="${cls}" x="78" y="31" fill="${fill}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="26" font-weight="700" letter-spacing="3">${digits}</text>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="44" viewBox="0 0 ${width} 44" role="img" aria-label="${grouped(count)} profile views">
	<title>${grouped(count)} profile views</title>
	<style>
		.c { animation: c 3.2s steps(1) infinite; mix-blend-mode: screen; }
		.m { animation: m 3.2s steps(1) infinite; mix-blend-mode: screen; }
		.s { animation: s 3.2s linear infinite; }
		@keyframes c { 0%, 86%, 100% { transform: translate(0, 0); } 88% { transform: translate(-3px, 1px); } 91% { transform: translate(2px, -1px); } 94% { transform: translate(-1px, 0); } }
		@keyframes m { 0%, 86%, 100% { transform: translate(0, 0); } 88% { transform: translate(3px, -1px); } 91% { transform: translate(-2px, 1px); } 94% { transform: translate(1px, 0); } }
		@keyframes s { 0% { transform: translateY(-8px); } 100% { transform: translateY(52px); } }
		@media (prefers-reduced-motion: reduce) { .c, .m, .s { animation: none; } }
	</style>
	<defs><clipPath id="r"><rect width="${width}" height="44" rx="10"/></clipPath></defs>
	<g clip-path="url(#r)">
		<rect width="${width}" height="44" fill="${c.bg}"/>
		<text x="14" y="27" fill="${c.label}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" letter-spacing="2">VIEWS</text>
		${text(c.accent, "c")}
		${text(c.accent2, "m")}
		${text(c.fg)}
		<rect class="s" x="0" y="0" width="${width}" height="3" fill="#ffffff" opacity="0.08"/>
	</g>
</svg>`;
}

/** Two-part flat badge in the familiar shields style. */
function flatSvg(count: number, c: Colors): string {
	const label = "profile views";
	const value = grouped(count);
	const labelWidth = 92;
	const valueWidth = value.length * 7.5 + 16;
	const width = labelWidth + valueWidth;
	const font = `font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11"`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img" aria-label="${label}: ${value}">
	<title>${label}: ${value}</title>
	<linearGradient id="g" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
	<clipPath id="r"><rect width="${width}" height="20" rx="3"/></clipPath>
	<g clip-path="url(#r)">
		<rect width="${labelWidth}" height="20" fill="${c.bg}"/>
		<rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${c.accent}"/>
		<rect width="${width}" height="20" fill="url(#g)"/>
	</g>
	<g fill="${c.fg}" text-anchor="middle" ${font}>
		<text x="${labelWidth / 2}" y="14" textLength="${labelWidth - 14}">${label}</text>
		<text x="${labelWidth + valueWidth / 2}" y="14">${value}</text>
	</g>
</svg>`;
}

/** Warm gradient pill that matches the giews landing page. */
function sunsetSvg(count: number, c: Colors): string {
	const value = grouped(count);
	const width = value.length * 13 + 118;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40" role="img" aria-label="${value} profile views">
	<title>${value} profile views</title>
	<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c.bg}"/><stop offset=".5" stop-color="${c.accent}"/><stop offset="1" stop-color="${c.accent2}"/></linearGradient></defs>
	<rect width="${width}" height="40" rx="20" fill="url(#g)"/>
	<circle cx="20" cy="20" r="13" fill="${c.fg}"/>
	${eye(12, 12, c.bg)}
	<text x="42" y="26.5" fill="${c.fg}" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="19" font-weight="700">${value}</text>
	<text x="${width - 16}" y="25.5" text-anchor="end" fill="${c.label}" fill-opacity=".85" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="13">views</text>
</svg>`;
}

/** Quiet light card that sits well on a plain README. */
function minimalSvg(count: number, c: Colors): string {
	const value = grouped(count);
	const width = value.length * 12 + 140;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40" role="img" aria-label="${value} profile views">
	<title>${value} profile views</title>
	<rect x=".5" y=".5" width="${width - 1}" height="39" rx="11" fill="${c.bg}" stroke="${c.accent}"/>
	${eye(13, 12, c.fg)}
	<text x="38" y="25.5" fill="${c.label}" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="13">Profile views</text>
	<text x="${width - 14}" y="26.5" text-anchor="end" fill="${c.fg}" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="18" font-weight="700">${value}</text>
</svg>`;
}
