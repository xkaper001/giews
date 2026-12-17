/**
 * The first themed layouts. They used to come in twelve fixed colour themes,
 * with names like `neon-grape`; now each is one design whose colours can be
 * changed, and those older names still work (see badges.ts).
 */
import type { Colors, Theme, Tone } from "./colors.ts";
import { icon } from "./parts.ts";

export interface Layout {
	name: string;
	title: string;
	category: string;
	tone: Tone;
	colors: Partial<Colors>;
	/** How a theme's colours land on this layout's slots, as the old themed names drew it. */
	fromTheme(theme: Theme): Partial<Colors>;
	render(count: number, c: Colors): string;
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
export const eye = (x: number, y: number, color: string) => icon("eye", x, y, 16, color);

/** Soft rounded pill with an eye in a coloured dot. */
function pill(count: number, c: Colors): string {
	const value = grouped(count);
	const valueWidth = value.length * 9.6;
	const width = Math.round(36 + valueWidth + 52);
	return `${open(width, 32, `${value} profile views`)}
	<rect width="${width}" height="32" rx="16" fill="${c.bg}"/>
	<circle cx="16" cy="16" r="12" fill="${c.accent}"/>
	${eye(8, 8, "#fff")}
	<text x="36" y="21.5" fill="${c.fg}" font-family="${SANS}" font-size="16" font-weight="700">${value}</text>
	<text x="${width - 14}" y="20.5" text-anchor="end" fill="${c.label}" font-family="${SANS}" font-size="12" font-weight="600">views</text>
</svg>`;
}

/** White badge with a thin coloured outline and a small caps label. */
function outline(count: number, c: Colors): string {
	const value = grouped(count);
	const width = Math.round(122 + value.length * 10.2 + 14);
	return `${open(width, 36, `${value} profile views`)}
	<rect x=".75" y=".75" width="${width - 1.5}" height="34.5" rx="9" fill="${c.bg}" stroke="${c.accent}" stroke-width="1.5"/>
	<text x="14" y="22" fill="${c.label}" font-family="${SANS}" font-size="10" font-weight="700" letter-spacing="1.4" textLength="92">PROFILE VIEWS</text>
	<line x1="118" y1="9" x2="118" y2="27" stroke="${c.accent}" stroke-opacity=".35"/>
	<text x="${width - 14}" y="23.5" text-anchor="end" fill="${c.fg}" font-family="${MONO}" font-size="17" font-weight="700">${value}</text>
</svg>`;
}

/** Gradient pill, like the sunset style, in each theme's colours. */
function gradient(count: number, c: Colors): string {
	const value = grouped(count);
	const width = value.length * 13 + 118;
	return `${open(width, 40, `${value} profile views`)}
	<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.accent2}"/></linearGradient></defs>
	<rect width="${width}" height="40" rx="20" fill="url(#g)"/>
	<circle cx="20" cy="20" r="13" fill="${c.fg}"/>
	${eye(12, 12, c.accent)}
	<text x="42" y="26.5" fill="${c.fg}" font-family="${SANS}" font-size="19" font-weight="700">${value}</text>
	<text x="${width - 16}" y="25.5" text-anchor="end" fill="${c.label}" fill-opacity=".85" font-family="${SANS}" font-size="13">views</text>
</svg>`;
}

/** Glowing digits on a dark panel. */
function neon(count: number, c: Colors): string {
	const value = grouped(count);
	const width = Math.round(78 + value.length * 16 + 16);
	return `${open(width, 44, `${value} profile views`)}
	<defs><filter id="n" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
	<rect width="${width}" height="44" rx="10" fill="${c.bg}"/>
	<rect x=".5" y=".5" width="${width - 1}" height="43" rx="9.5" fill="none" stroke="${c.accent}" stroke-opacity=".35"/>
	<text x="16" y="27" fill="${c.label}" fill-opacity=".75" font-family="${MONO}" font-size="10" letter-spacing="2">VIEWS</text>
	<text x="78" y="30.5" fill="${c.fg}" filter="url(#n)" font-family="${MONO}" font-size="24" font-weight="700" letter-spacing="1">${value}</text>
</svg>`;
}

/** Retro LCD screen with faint unlit digits behind the count. */
function lcd(count: number, c: Colors): string {
	const digits = count.toString().padStart(7, "0");
	const screenWidth = digits.length * 14 + 18;
	const width = 60 + screenWidth + 6;
	const text = (fill: string, opacity: string, chars: string) =>
		`<text x="${60 + screenWidth / 2}" y="27.5" text-anchor="middle" fill="${fill}" fill-opacity="${opacity}" font-family="${MONO}" font-size="20" font-weight="700" letter-spacing="2">${chars}</text>`;
	return `${open(width, 40, `${grouped(count)} profile views`)}
	<rect width="${width}" height="40" rx="8" fill="${c.bg}"/>
	<text x="13" y="24" fill="${c.label}" fill-opacity=".8" font-family="${MONO}" font-size="10" letter-spacing="1.5">VIEWS</text>
	<rect x="60" y="6" width="${screenWidth}" height="28" rx="4" fill="${c.accent}"/>
	<rect x="60" y="6" width="${screenWidth}" height="3" rx="1.5" fill="#000" fill-opacity=".06"/>
	${text(c.fg, ".09", "8".repeat(digits.length))}
	${text(c.fg, "1", digits)}
</svg>`;
}

/** Rolling counter: each digit on its own drum. */
function odometer(count: number, c: Colors): string {
	const digits = count.toString().padStart(6, "0").split("");
	const cell = 20;
	const gap = 3;
	const width = 36 + digits.length * (cell + gap) - gap + 10;
	const cells = digits
		.map((digit, i) => {
			const x = 36 + i * (cell + gap);
			return `<rect x="${x}" y="6" width="${cell}" height="28" rx="4" fill="${c.accent2}"/><rect x="${x}" y="19.5" width="${cell}" height="1" fill="#fff" fill-opacity=".08"/><text x="${x + cell / 2}" y="26.5" text-anchor="middle" fill="${c.fg}" font-family="${MONO}" font-size="18" font-weight="700">${digit}</text>`;
		})
		.join("");
	return `${open(width, 40, `${grouped(count)} profile views`)}
	<rect width="${width}" height="40" rx="9" fill="${c.bg}"/>
	${eye(11, 12, c.accent)}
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
function segment(count: number, c: Colors): string {
	const digits = count.toString().padStart(6, "0").split("");
	const w = 14;
	const h = 24;
	const s = 3;
	const step = w + 6;
	const top = 8;
	// Digits, then a gap, then room for the VIEWS label.
	const width = 14 + digits.length * step - 6 + 16 + 52;
	const rect = (x: number, y: number, rw: number, rh: number, lit: boolean) =>
		`<rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="1.2" fill="${c.fg}" fill-opacity="${lit ? 1 : 0.1}"/>`;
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
	<rect width="${width}" height="40" rx="8" fill="${c.bg}"/>
	${cells}
	<text x="${width - 12}" y="24" text-anchor="end" fill="${c.label}" fill-opacity=".7" font-family="${MONO}" font-size="10" letter-spacing="1.5">VIEWS</text>
</svg>`;
}

export const LAYOUTS: readonly Layout[] = [
	{
		name: "pill",
		title: "Pill",
		category: "Simple",
		tone: "light",
		colors: { bg: "#dfecfd", fg: "#0b2648", accent: "#1f6fd1", label: "#1f6fd1" },
		fromTheme: (t) => ({ bg: t.soft, fg: t.deep, accent: t.accent, label: t.accent }),
		render: pill,
	},
	{
		name: "outline",
		title: "Outline",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#4a1f0e", accent: "#f0662e", label: "#f0662e" },
		fromTheme: (t) => ({ bg: "#ffffff", fg: t.deep, accent: t.accent, label: t.accent }),
		render: outline,
	},
	{
		name: "gradient",
		title: "Gradient",
		category: "Bold",
		tone: "solid",
		colors: {
			bg: "#271650",
			accent2: "#7c4ddb",
			accent: "#7c4ddb",
			fg: "#ffffff",
			label: "#ffffff",
		},
		fromTheme: (t) => ({
			bg: t.deep,
			accent2: t.accent,
			accent: t.accent,
			fg: "#ffffff",
			label: "#ffffff",
		}),
		render: gradient,
	},
	{
		name: "neon",
		title: "Neon",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#0b0a10", fg: "#b48cff", accent: "#b48cff", label: "#b48cff" },
		fromTheme: (t) => ({ bg: "#0b0a10", fg: t.glow, accent: t.glow, label: t.glow }),
		render: neon,
	},
	{
		name: "lcd",
		title: "LCD",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#11301c", fg: "#11301c", accent: "#ddf2e4", label: "#ddf2e4" },
		fromTheme: (t) => ({ bg: t.deep, fg: t.deep, accent: t.soft, label: t.soft }),
		render: lcd,
	},
	{
		name: "odometer",
		title: "Odometer",
		category: "Retro",
		tone: "light",
		colors: { bg: "#ffe9dc", fg: "#ff8a4c", accent: "#f0662e", accent2: "#4a1f0e" },
		fromTheme: (t) => ({ bg: t.soft, fg: t.glow, accent: t.accent, accent2: t.deep }),
		render: odometer,
	},
	{
		name: "segment",
		title: "Segment",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#07302b", fg: "#2ee6d0", label: "#2ee6d0" },
		fromTheme: (t) => ({ bg: t.deep, fg: t.glow, label: t.glow }),
		render: segment,
	},
];
