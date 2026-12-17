import { terminalSvg } from "./svg.ts";
import { LAYOUTS, THEMES, eye } from "./templates.ts";

/**
 * Every badge template, by the path segment after the username:
 * /:username/:template. `terminal` is the default and is used for any name
 * not listed here, so existing badge URLs keep their look.
 */
export interface Template {
	/** URL name, for example `neon-grape`. Never rename one: badges in READMEs use it. */
	name: string;
	title: string;
	category: string;
	/** Light on dark, so a preview should sit on a dark panel. */
	dark: boolean;
	/** Shown in the rotating badge on the landing page. */
	featured: boolean;
	render(count: number): string;
}

const CLASSIC: Template[] = [
	{
		name: "terminal",
		title: "Terminal",
		category: "Classic",
		dark: false,
		featured: true,
		render: (n) => terminalSvg(n),
	},
	{
		name: "glitch",
		title: "Glitch",
		category: "Classic",
		dark: true,
		featured: true,
		render: (n) => glitchSvg(n),
	},
	{
		name: "flat",
		title: "Flat",
		category: "Classic",
		dark: false,
		featured: true,
		render: (n) => flatSvg(n),
	},
	{
		name: "sunset",
		title: "Sunset",
		category: "Classic",
		dark: false,
		featured: true,
		render: (n) => sunsetSvg(n),
	},
	{
		name: "minimal",
		title: "Minimal",
		category: "Classic",
		dark: false,
		featured: true,
		render: (n) => minimalSvg(n),
	},
];

// A few themed templates join the classics in the landing page's rotation.
const FEATURED = new Set([
	"neon-grape",
	"segment-mint",
	"lcd-forest",
	"pill-ocean",
	"odometer-ember",
]);

export const TEMPLATES: readonly Template[] = [
	...CLASSIC,
	...LAYOUTS.flatMap((layout) =>
		THEMES.map((theme) => {
			const name = `${layout.name}-${theme.name}`;
			return {
				name,
				title: `${layout.title} ${theme.title}`,
				category: layout.title,
				dark: layout.dark,
				featured: FEATURED.has(name),
				render: (count: number) => layout.render(theme, count),
			};
		}),
	),
];

const BY_NAME = new Map(TEMPLATES.map((template) => [template.name, template]));

/** The template for a URL segment; unknown names get the terminal badge. */
export function badgeStyle(name: string | undefined): string {
	const lower = (name ?? "").toLowerCase();
	return BY_NAME.has(lower) ? lower : "terminal";
}

export function renderBadge(style: string, count: number): string {
	return (BY_NAME.get(style) ?? BY_NAME.get("terminal")!).render(count);
}

const grouped = (count: number) => count.toLocaleString("en-US");

/** Dark panel with digits that tear into cyan and magenta every few seconds. */
function glitchSvg(count: number): string {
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
		<rect width="${width}" height="44" fill="#0d0b12"/>
		<text x="14" y="27" fill="#8a7fa6" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" letter-spacing="2">VIEWS</text>
		${text("#00e5ff", "c")}
		${text("#ff2bd6", "m")}
		${text("#f4f1ff")}
		<rect class="s" x="0" y="0" width="${width}" height="3" fill="#ffffff" opacity="0.08"/>
	</g>
</svg>`;
}

/** Two-part flat badge in the familiar shields style. */
function flatSvg(count: number): string {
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
		<rect width="${labelWidth}" height="20" fill="#3d3530"/>
		<rect x="${labelWidth}" width="${valueWidth}" height="20" fill="#f0662e"/>
		<rect width="${width}" height="20" fill="url(#g)"/>
	</g>
	<g fill="#fff" text-anchor="middle" ${font}>
		<text x="${labelWidth / 2}" y="14" textLength="${labelWidth - 14}">${label}</text>
		<text x="${labelWidth + valueWidth / 2}" y="14">${value}</text>
	</g>
</svg>`;
}

/** Warm gradient pill that matches the giews landing page. */
function sunsetSvg(count: number): string {
	const value = grouped(count);
	const width = value.length * 13 + 118;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40" role="img" aria-label="${value} profile views">
	<title>${value} profile views</title>
	<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8b4f68"/><stop offset=".5" stop-color="#c4704d"/><stop offset="1" stop-color="#f0a03f"/></linearGradient></defs>
	<rect width="${width}" height="40" rx="20" fill="url(#g)"/>
	<circle cx="20" cy="20" r="13" fill="#fff7f0"/>
	${eye(12, 12, "#8b4f68")}
	<text x="42" y="26.5" fill="#fff7f0" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="19" font-weight="700">${value}</text>
	<text x="${width - 16}" y="25.5" text-anchor="end" fill="#fff7f0" fill-opacity=".85" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="13">views</text>
</svg>`;
}

/** Quiet light card that sits well on a plain README. */
function minimalSvg(count: number): string {
	const value = grouped(count);
	const width = value.length * 12 + 140;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40" role="img" aria-label="${value} profile views">
	<title>${value} profile views</title>
	<rect x=".5" y=".5" width="${width - 1}" height="39" rx="11" fill="#fffdfb" stroke="#e6ddd3"/>
	${eye(13, 12, "#1c1714")}
	<text x="38" y="25.5" fill="#6f655d" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="13">Profile views</text>
	<text x="${width - 14}" y="26.5" text-anchor="end" fill="#1c1714" font-family="Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="18" font-weight="700">${value}</text>
</svg>`;
}
