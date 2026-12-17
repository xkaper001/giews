/**
 * Themed badge layouts. Each layout is drawn in each colour theme, and the
 * template's URL name is `<layout>-<theme>`, for example `neon-grape`.
 */

export interface Theme {
	name: string;
	title: string;
	/** Main colour, used for fills on light backgrounds. */
	accent: string;
	/** Dark shade, for text on light fills and for dark panels. */
	deep: string;
	/** Light tint, for soft backgrounds. */
	soft: string;
	/** Bright colour that reads well on a dark panel. */
	glow: string;
}

export const THEMES: readonly Theme[] = [
	{
		name: "ember",
		title: "Ember",
		accent: "#f0662e",
		deep: "#4a1f0e",
		soft: "#ffe9dc",
		glow: "#ff8a4c",
	},
	{
		name: "ocean",
		title: "Ocean",
		accent: "#1f6fd1",
		deep: "#0b2648",
		soft: "#dfecfd",
		glow: "#5aa9ff",
	},
	{
		name: "forest",
		title: "Forest",
		accent: "#2f8a4f",
		deep: "#11301c",
		soft: "#ddf2e4",
		glow: "#4ade80",
	},
	{
		name: "grape",
		title: "Grape",
		accent: "#7c4ddb",
		deep: "#271650",
		soft: "#ede5fb",
		glow: "#b48cff",
	},
	{
		name: "rose",
		title: "Rose",
		accent: "#d9407a",
		deep: "#4a1128",
		soft: "#fde4ee",
		glow: "#ff72a8",
	},
	{
		name: "slate",
		title: "Slate",
		accent: "#475569",
		deep: "#1b222c",
		soft: "#e8ecf1",
		glow: "#cbd5e1",
	},
	{
		name: "mint",
		title: "Mint",
		accent: "#0f9e8e",
		deep: "#07302b",
		soft: "#d8f5f0",
		glow: "#2ee6d0",
	},
	{
		name: "gold",
		title: "Gold",
		accent: "#c98a12",
		deep: "#3a2805",
		soft: "#fbf0d3",
		glow: "#fbbf24",
	},
	{
		name: "sky",
		title: "Sky",
		accent: "#0891c9",
		deep: "#062c3e",
		soft: "#dcf3fc",
		glow: "#38bdf8",
	},
	{
		name: "cherry",
		title: "Cherry",
		accent: "#d02626",
		deep: "#430b0b",
		soft: "#fde3e3",
		glow: "#ff5c5c",
	},
	{
		name: "mono",
		title: "Mono",
		accent: "#262626",
		deep: "#0a0a0a",
		soft: "#ededed",
		glow: "#f5f5f5",
	},
	{
		name: "midnight",
		title: "Midnight",
		accent: "#3b3a9e",
		deep: "#0f0e2c",
		soft: "#e3e6ff",
		glow: "#a5b4fc",
	},
];

export interface Layout {
	name: string;
	title: string;
	/** Whether the badge is light on dark, so previews can sit on a dark panel. */
	dark: boolean;
	render(theme: Theme, count: number): string;
}

const SANS = "Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

const grouped = (count: number) => count.toLocaleString("en-US");

/** The opening tag, title and accessible name every badge shares. */
function open(width: number, height: number, label: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">
	<title>${label}</title>`;
}

// An eye, drawn in a 16 by 16 box.
export const eye = (x: number, y: number, color: string) =>
	`<g transform="translate(${x} ${y})" fill="none" stroke="${color}" stroke-width="1.6"><path d="M1 8s2.6-4.8 7-4.8S15 8 15 8s-2.6 4.8-7 4.8S1 8 1 8Z"/><circle cx="8" cy="8" r="2.2" fill="${color}" stroke="none"/></g>`;

/** Two-part shields-style badge. */
function flat(t: Theme, count: number): string {
	const label = "profile views";
	const value = grouped(count);
	const labelWidth = 92;
	const valueWidth = value.length * 7.5 + 16;
	const width = labelWidth + valueWidth;
	return `${open(width, 20, `${label}: ${value}`)}
	<linearGradient id="g" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
	<clipPath id="r"><rect width="${width}" height="20" rx="3"/></clipPath>
	<g clip-path="url(#r)">
		<rect width="${labelWidth}" height="20" fill="${t.deep}"/>
		<rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${t.accent}"/>
		<rect width="${width}" height="20" fill="url(#g)"/>
	</g>
	<g fill="#fff" text-anchor="middle" font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11">
		<text x="${labelWidth / 2}" y="14" textLength="${labelWidth - 14}">${label}</text>
		<text x="${labelWidth + valueWidth / 2}" y="14">${value}</text>
	</g>
</svg>`;
}

/** Soft rounded pill with an eye in a coloured dot. */
function pill(t: Theme, count: number): string {
	const value = grouped(count);
	const valueWidth = value.length * 9.6;
	const width = Math.round(36 + valueWidth + 52);
	return `${open(width, 32, `${value} profile views`)}
	<rect width="${width}" height="32" rx="16" fill="${t.soft}"/>
	<circle cx="16" cy="16" r="12" fill="${t.accent}"/>
	${eye(8, 8, "#fff")}
	<text x="36" y="21.5" fill="${t.deep}" font-family="${SANS}" font-size="16" font-weight="700">${value}</text>
	<text x="${width - 14}" y="20.5" text-anchor="end" fill="${t.accent}" font-family="${SANS}" font-size="12" font-weight="600">views</text>
</svg>`;
}

/** White badge with a thin coloured outline and a small caps label. */
function outline(t: Theme, count: number): string {
	const value = grouped(count);
	const width = Math.round(122 + value.length * 10.2 + 14);
	return `${open(width, 36, `${value} profile views`)}
	<rect x=".75" y=".75" width="${width - 1.5}" height="34.5" rx="9" fill="#fff" stroke="${t.accent}" stroke-width="1.5"/>
	<text x="14" y="22" fill="${t.accent}" font-family="${SANS}" font-size="10" font-weight="700" letter-spacing="1.4" textLength="92">PROFILE VIEWS</text>
	<line x1="118" y1="9" x2="118" y2="27" stroke="${t.accent}" stroke-opacity=".35"/>
	<text x="${width - 14}" y="23.5" text-anchor="end" fill="${t.deep}" font-family="${MONO}" font-size="17" font-weight="700">${value}</text>
</svg>`;
}

/** Gradient pill, like the sunset style, in each theme's colours. */
function gradient(t: Theme, count: number): string {
	const value = grouped(count);
	const width = value.length * 13 + 118;
	return `${open(width, 40, `${value} profile views`)}
	<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${t.deep}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient></defs>
	<rect width="${width}" height="40" rx="20" fill="url(#g)"/>
	<circle cx="20" cy="20" r="13" fill="#fff"/>
	${eye(12, 12, t.accent)}
	<text x="42" y="26.5" fill="#fff" font-family="${SANS}" font-size="19" font-weight="700">${value}</text>
	<text x="${width - 16}" y="25.5" text-anchor="end" fill="#fff" fill-opacity=".85" font-family="${SANS}" font-size="13">views</text>
</svg>`;
}

/** Glowing digits on a dark panel. */
function neon(t: Theme, count: number): string {
	const value = grouped(count);
	const width = Math.round(78 + value.length * 16 + 16);
	return `${open(width, 44, `${value} profile views`)}
	<defs><filter id="n" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
	<rect width="${width}" height="44" rx="10" fill="#0b0a10"/>
	<rect x=".5" y=".5" width="${width - 1}" height="43" rx="9.5" fill="none" stroke="${t.glow}" stroke-opacity=".35"/>
	<text x="16" y="27" fill="${t.glow}" fill-opacity=".75" font-family="${MONO}" font-size="10" letter-spacing="2">VIEWS</text>
	<text x="78" y="30.5" fill="${t.glow}" filter="url(#n)" font-family="${MONO}" font-size="24" font-weight="700" letter-spacing="1">${value}</text>
</svg>`;
}

/** Retro LCD screen with faint unlit digits behind the count. */
function lcd(t: Theme, count: number): string {
	const digits = count.toString().padStart(7, "0");
	const screenWidth = digits.length * 14 + 18;
	const width = 60 + screenWidth + 6;
	const text = (fill: string, opacity: string, chars: string) =>
		`<text x="${60 + screenWidth / 2}" y="27.5" text-anchor="middle" fill="${fill}" fill-opacity="${opacity}" font-family="${MONO}" font-size="20" font-weight="700" letter-spacing="2">${chars}</text>`;
	return `${open(width, 40, `${grouped(count)} profile views`)}
	<rect width="${width}" height="40" rx="8" fill="${t.deep}"/>
	<text x="13" y="24" fill="${t.soft}" fill-opacity=".8" font-family="${MONO}" font-size="10" letter-spacing="1.5">VIEWS</text>
	<rect x="60" y="6" width="${screenWidth}" height="28" rx="4" fill="${t.soft}"/>
	<rect x="60" y="6" width="${screenWidth}" height="3" rx="1.5" fill="#000" fill-opacity=".06"/>
	${text(t.deep, ".09", "8".repeat(digits.length))}
	${text(t.deep, "1", digits)}
</svg>`;
}

/** Rolling counter: each digit on its own drum. */
function odometer(t: Theme, count: number): string {
	const digits = count.toString().padStart(6, "0").split("");
	const cell = 20;
	const gap = 3;
	const width = 36 + digits.length * (cell + gap) - gap + 10;
	const cells = digits
		.map((digit, i) => {
			const x = 36 + i * (cell + gap);
			return `<rect x="${x}" y="6" width="${cell}" height="28" rx="4" fill="${t.deep}"/><rect x="${x}" y="19.5" width="${cell}" height="1" fill="#fff" fill-opacity=".08"/><text x="${x + cell / 2}" y="26.5" text-anchor="middle" fill="${t.glow}" font-family="${MONO}" font-size="18" font-weight="700">${digit}</text>`;
		})
		.join("");
	return `${open(width, 40, `${grouped(count)} profile views`)}
	<rect width="${width}" height="40" rx="9" fill="${t.soft}"/>
	${eye(11, 12, t.accent)}
	${cells}
</svg>`;
}

// Which of the seven segments (a to g) light up for each digit.
const SEGMENTS = [
	"abcdef",
	"bc",
	"abdeg",
	"abcdg",
	"bcfg",
	"acdfg",
	"acdefg",
	"abc",
	"abcdefg",
	"abcdfg",
];

/** Seven-segment display, with the unlit segments faintly visible. */
function segment(t: Theme, count: number): string {
	const digits = count.toString().padStart(6, "0").split("");
	const w = 14;
	const h = 24;
	const s = 3;
	const step = w + 6;
	const top = 8;
	// Digits, then a gap, then room for the VIEWS label.
	const width = 14 + digits.length * step - 6 + 16 + 52;
	const rect = (x: number, y: number, rw: number, rh: number, lit: boolean) =>
		`<rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="1.2" fill="${t.glow}" fill-opacity="${lit ? 1 : 0.1}"/>`;
	const half = h / 2;
	const cells = digits
		.map((digit, i) => {
			const x = 14 + i * step;
			const on = SEGMENTS[Number(digit)] ?? "";
			const parts: [string, number, number, number, number][] = [
				["a", x + 2, top, w - 4, s],
				["b", x + w - s, top + 2, s, half - 3],
				["c", x + w - s, top + half + 1, s, half - 3],
				["d", x + 2, top + h - s, w - 4, s],
				["e", x, top + half + 1, s, half - 3],
				["f", x, top + 2, s, half - 3],
				["g", x + 2, top + half - s / 2, w - 4, s],
			];
			return parts
				.map(([name, px, py, pw, ph]) => rect(px, py, pw, ph, on.includes(name)))
				.join("");
		})
		.join("");
	return `${open(width, 40, `${grouped(count)} profile views`)}
	<rect width="${width}" height="40" rx="8" fill="${t.deep}"/>
	${cells}
	<text x="${width - 12}" y="24" text-anchor="end" fill="${t.glow}" fill-opacity=".7" font-family="${MONO}" font-size="10" letter-spacing="1.5">VIEWS</text>
</svg>`;
}

export const LAYOUTS: readonly Layout[] = [
	{ name: "flat", title: "Flat", dark: false, render: flat },
	{ name: "pill", title: "Pill", dark: false, render: pill },
	{ name: "outline", title: "Outline", dark: false, render: outline },
	{ name: "gradient", title: "Gradient", dark: false, render: gradient },
	{ name: "neon", title: "Neon", dark: true, render: neon },
	{ name: "lcd", title: "LCD", dark: false, render: lcd },
	{ name: "odometer", title: "Odometer", dark: false, render: odometer },
	{ name: "segment", title: "Segment", dark: false, render: segment },
];
