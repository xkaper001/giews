/**
 * Widget badges: designs drawn by hand rather than composed from parts, such
 * as a gauge, a calendar page or a postage stamp. Their colour slots mean the
 * same as in designs.ts.
 */
import type { Colors, Tone } from "./colors.ts";
import { formatCount, icon, r1, text, textWidth } from "./parts.ts";

export interface Widget {
	name: string;
	title: string;
	category: string;
	tone: Tone;
	colors: Partial<Colors>;
	render(count: number, c: Colors): string;
}

const grouped = (n: number) => n.toLocaleString("en-US");

function open(width: number, height: number, count: number): string {
	const label = `${grouped(count)} profile views`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">
	<title>${label}</title>`;
}

/** The next round goal above a count (10, 20, 50, 100, ...) and how far along it is. */
export function milestone(count: number): { goal: number; share: number } {
	for (let power = 1; ; power++) {
		for (const step of [1, 2, 5]) {
			const goal = step * 10 ** power;
			if (goal > count) return { goal, share: count / goal };
		}
	}
}

function gauge(count: number, c: Colors): string {
	const { goal, share } = milestone(count);
	const value = formatCount(count, "compact");
	const big = { font: "sans" as const, size: 20, weight: 800 };
	const small = { font: "sans" as const, size: 9, weight: 600 };
	const valueW = textWidth(value, big.font, big.size);
	const goalText = `GOAL ${formatCount(goal, "compact")}`;
	const width = Math.round(80 + Math.max(valueW, textWidth(goalText, small.font, small.size)) + 16);
	const cx = 40;
	const cy = 40;
	const r = 26;
	const angle = Math.PI * (1 - share);
	const ex = r1(cx + r * Math.cos(angle));
	const ey = r1(cy - r * Math.sin(angle));
	const arc = (end: string, color: string, opacity = "") =>
		`<path d="M${cx - r} ${cy}A${r} ${r} 0 0 1 ${end}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"${opacity}/>`;
	return `${open(width, 52, count)}
	<rect width="${width}" height="52" rx="12" fill="${c.bg}"/>
	${arc(`${cx + r} ${cy}`, c.label, ` stroke-opacity=".22"`)}
	${share > 0 ? arc(`${ex} ${ey}`, c.accent) : ""}
	<line x1="${cx}" y1="${cy}" x2="${r1(cx + (r - 9) * Math.cos(angle))}" y2="${r1(cy - (r - 9) * Math.sin(angle))}" stroke="${c.fg}" stroke-width="2.4" stroke-linecap="round"/>
	<circle cx="${cx}" cy="${cy}" r="3.4" fill="${c.fg}"/>
	${text(value, 80, 28, big, c.fg)}
	${text(goalText, 80, 41, small, c.label)}
</svg>`;
}

function ring(count: number, c: Colors): string {
	const { share } = milestone(count);
	const value = formatCount(count, "compact");
	const size = value.length > 4 ? 10 : 12;
	const r = 18;
	const circumference = 2 * Math.PI * r;
	const lab = { font: "rounded" as const, size: 13, weight: 700 };
	const width = Math.round(56 + textWidth("profile views", lab.font, lab.size) + 16);
	const valueW = textWidth(value, "rounded", size);
	return `${open(width, 48, count)}
	<rect width="${width}" height="48" rx="24" fill="${c.bg}"/>
	<circle cx="24" cy="24" r="${r}" fill="none" stroke="${c.label}" stroke-opacity=".22" stroke-width="4"/>
	<circle cx="24" cy="24" r="${r}" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${r1(circumference * share)} ${r1(circumference)}" transform="rotate(-90 24 24)"/>
	${text(value, 24 - valueW / 2, 24 + size * 0.36, { font: "rounded", size, weight: 800 }, c.fg)}
	${text("profile views", 54, 28.5, lab, c.label)}
</svg>`;
}

function progress(count: number, c: Colors): string {
	const { goal, share } = milestone(count);
	const head = { font: "sans" as const, size: 13, weight: 700 };
	const tail = { font: "sans" as const, size: 10, weight: 500 };
	const left = `${grouped(count)} views`;
	const right = `goal ${grouped(goal)}`;
	const width = Math.round(
		Math.max(
			170,
			textWidth(left, head.font, head.size) + textWidth(right, tail.font, tail.size) + 40,
		),
	);
	const bar = width - 24;
	return `${open(width, 44, count)}
	<rect width="${width}" height="44" rx="10" fill="${c.bg}"/>
	${text(left, 12, 19, head, c.fg)}
	${text(right, width - 12 - textWidth(right, tail.font, tail.size), 19, tail, c.label)}
	<rect x="12" y="27" width="${bar}" height="7" rx="3.5" fill="${c.label}" fill-opacity=".2"/>
	<rect x="12" y="27" width="${r1(Math.max(7, bar * share))}" height="7" rx="3.5" fill="${c.accent}"/>
</svg>`;
}

function battery(count: number, c: Colors): string {
	const { share } = milestone(count);
	const value = grouped(count);
	const style = { font: "mono" as const, size: 16, weight: 700 };
	const width = Math.round(70 + textWidth(value, style.font, style.size) + 14);
	const level = r1(Math.max(3, 34 * share));
	return `${open(width, 36, count)}
	<rect width="${width}" height="36" rx="8" fill="${c.bg}"/>
	<rect x="11" y="9" width="42" height="18" rx="4" fill="none" stroke="${c.label}" stroke-width="2"/>
	<rect x="54" y="14" width="3" height="8" rx="1.2" fill="${c.label}"/>
	<rect x="15" y="13" width="${level}" height="10" rx="2" fill="${c.accent}"/>
	${text(value, 66, 23.5, style, c.fg)}
</svg>`;
}

function calendar(count: number, c: Colors): string {
	const value = formatCount(count, "compact");
	const style = { font: "sans" as const, size: 22, weight: 800 };
	const width = Math.round(Math.max(64, textWidth(value, style.font, style.size) + 24));
	const valueW = textWidth(value, style.font, style.size);
	const labelW = textWidth("VIEWS", "sans", 9, 1.5);
	return `${open(width, 64, count)}
	<rect x=".5" y="4.5" width="${width - 1}" height="59" rx="8" fill="${c.bg}" stroke="${c.label}" stroke-opacity=".3"/>
	<path d="M.5 12.5a8 8 0 0 1 8-8h${width - 17}a8 8 0 0 1 8 8v8H.5Z" fill="${c.accent}"/>
	<rect x="${r1(width * 0.3 - 2)}" y="0" width="4" height="10" rx="2" fill="${c.fg}"/>
	<rect x="${r1(width * 0.7 - 2)}" y="0" width="4" height="10" rx="2" fill="${c.fg}"/>
	${text("VIEWS", (width - labelW) / 2, 17.5, { font: "sans", size: 9, weight: 800, spacing: 1.5 }, c.bg)}
	${text(value, (width - valueW) / 2, 51, style, c.fg)}
</svg>`;
}

function plate(count: number, c: Colors): string {
	const value = String(count).padStart(6, "0");
	const style = { font: "condensed" as const, size: 26, weight: 700, spacing: 2 };
	const valueW = textWidth(value, style.font, style.size, style.spacing);
	const width = Math.round(valueW + 44);
	const head = textWidth("PROFILE VIEWS", "sans", 7, 1.5);
	const bolt = (x: number) => `<circle cx="${x}" cy="8" r="2" fill="${c.label}"/>`;
	return `${open(width, 48, count)}
	<rect x="1" y="1" width="${width - 2}" height="46" rx="6" fill="${c.bg}" stroke="${c.accent}" stroke-width="2"/>
	<rect x="4.5" y="4.5" width="${width - 9}" height="39" rx="3.5" fill="none" stroke="${c.accent}" stroke-opacity=".35"/>
	${bolt(14)}${bolt(width - 14)}
	${text("PROFILE VIEWS", (width - head) / 2, 13, { font: "sans", size: 7, weight: 700, spacing: 1.5 }, c.label)}
	${text(value, (width - valueW) / 2, 39, style, c.fg)}
</svg>`;
}

// Bar widths for each digit: four bars and four gaps, like a barcode.
const BARS = ["3211", "2221", "2122", "1411", "1132", "1231", "1114", "1312", "1213", "3112"];

function barcode(count: number, c: Colors): string {
	const value = String(count).padStart(7, "0");
	const unit = 1.4;
	const bars: string[] = [];
	let x = 12;
	const guard = () => {
		bars.push(`<rect x="${r1(x)}" y="6" width="${unit}" height="30" fill="${c.fg}"/>`);
		x += unit * 2;
		bars.push(`<rect x="${r1(x)}" y="6" width="${unit}" height="30" fill="${c.fg}"/>`);
		x += unit * 2;
	};
	guard();
	for (const digit of value) {
		const widths = BARS[Number(digit)] ?? BARS[0]!;
		Array.from(widths).forEach((w, i) => {
			const width = Number(w) * unit;
			if (i % 2 === 0)
				bars.push(`<rect x="${r1(x)}" y="6" width="${r1(width)}" height="26" fill="${c.fg}"/>`);
			x += width;
		});
	}
	guard();
	const width = Math.round(x + 12);
	const style = { font: "mono" as const, size: 9, weight: 500, spacing: 2.2 };
	const textW = textWidth(value, style.font, style.size, style.spacing);
	return `${open(width, 46, count)}
	<rect width="${width}" height="46" rx="4" fill="${c.bg}"/>
	${bars.join("")}
	<rect x="${r1((width - textW) / 2 - 3)}" y="33" width="${r1(textW + 6)}" height="11" fill="${c.bg}"/>
	${text(value, (width - textW) / 2, 42, style, c.label)}
</svg>`;
}

function stamp(count: number, c: Colors): string {
	const value = grouped(count);
	const style = { font: "serif" as const, size: 20, weight: 700 };
	const valueW = textWidth(value, style.font, style.size);
	const labelW = textWidth("PROFILE VIEWS", "serif", 7, 1.5);
	const width = Math.round(Math.max(valueW, labelW) + 36);
	const height = 64;
	const holes: string[] = [];
	for (let x = 4; x <= width - 3; x += 8)
		holes.push(`<circle cx="${x}" cy="0" r="2.6"/><circle cx="${x}" cy="${height}" r="2.6"/>`);
	for (let y = 4; y <= height - 3; y += 8)
		holes.push(`<circle cx="0" cy="${y}" r="2.6"/><circle cx="${width}" cy="${y}" r="2.6"/>`);
	return `${open(width, height, count)}
	<defs><mask id="m"><rect width="${width}" height="${height}" fill="#fff"/><g fill="#000">${holes.join("")}</g></mask></defs>
	<rect width="${width}" height="${height}" fill="${c.bg}" mask="url(#m)"/>
	<rect x="7.5" y="7.5" width="${width - 15}" height="${height - 15}" fill="none" stroke="${c.accent}" stroke-width="1.2"/>
	${icon("star", width / 2 - 5, 12, 10, c.accent)}
	${text(value, (width - valueW) / 2, 40, style, c.fg)}
	${text("PROFILE VIEWS", (width - labelW) / 2, 51, { font: "serif", size: 7, weight: 400, spacing: 1.5 }, c.label)}
</svg>`;
}

function receipt(count: number, c: Colors): string {
	const value = grouped(count);
	const style = { font: "mono" as const, size: 11, weight: 700 };
	const small = { font: "mono" as const, size: 9, weight: 400 };
	const width = Math.max(150, Math.round(textWidth(`VIEWS  ${value}`, "mono", 11) + 60));
	const valueW = textWidth(value, style.font, style.size);
	const headW = textWidth("PROFILE VIEWS", small.font, small.size);
	const thanksW = textWidth("* THANK YOU *", small.font, small.size);
	// A torn, zigzag bottom edge, drawn from right to left.
	let edge = "";
	for (let x = width; x > 0; x -= 8) edge += `L${r1(x - 4)} 62L${Math.max(0, x - 8)} 58`;
	const dotsFrom = 12 + textWidth("VIEWS", "mono", 11) + 6;
	const dotsTo = width - 12 - valueW - 6;
	return `${open(width, 64, count)}
	<path d="M0 0H${width}V58${edge}Z" fill="${c.bg}"/>
	<path d="M0 0H${width}V58${edge}Z" fill="none" stroke="${c.label}" stroke-opacity=".25"/>
	${text("PROFILE VIEWS", (width - headW) / 2, 15, small, c.label)}
	<line x1="10" y1="21" x2="${width - 10}" y2="21" stroke="${c.label}" stroke-dasharray="2 2" stroke-opacity=".6"/>
	${text("VIEWS", 12, 36, style, c.fg)}
	<line x1="${r1(dotsFrom)}" y1="35" x2="${r1(dotsTo)}" y2="35" stroke="${c.label}" stroke-dasharray="1 3" stroke-linecap="round" stroke-width="1.4"/>
	${text(value, width - 12 - valueW, 36, style, c.accent)}
	${text("* THANK YOU *", (width - thanksW) / 2, 51, small, c.label)}
</svg>`;
}

function sticky(count: number, c: Colors): string {
	const value = grouped(count);
	const style = { font: "hand" as const, size: 20, weight: 700 };
	const valueW = textWidth(value, style.font, style.size);
	const w = Math.round(Math.max(72, valueW + 26));
	const width = w + 8;
	const labelW = textWidth("views", "hand", 12);
	return `${open(width, 76, count)}
	<g transform="rotate(-2.5 ${width / 2} 38)">
		<path d="M4 6H${w + 4}V${66}L${w - 10} 72H4Z" fill="${c.bg}"/>
		<path d="M${w + 4} 66L${w - 10} 72L${w - 7} 63Z" fill="${c.accent2}"/>
		<rect x="${r1(width / 2 - 14)}" y="2" width="28" height="9" fill="${c.accent}" fill-opacity=".55"/>
		${text(value, (width - valueW) / 2, 41, style, c.fg)}
		${text("views", (width - labelW) / 2, 57, { font: "hand", size: 12, weight: 400 }, c.label)}
	</g>
</svg>`;
}

function consoleWindow(count: number, c: Colors): string {
	const value = grouped(count);
	const style = { font: "mono" as const, size: 16, weight: 700 };
	const prompt = { font: "mono" as const, size: 11, weight: 400 };
	const width = Math.round(Math.max(150, textWidth(value, style.font, style.size) + 44));
	return `${open(width, 62, count)}
	<rect width="${width}" height="62" rx="8" fill="${c.bg}"/>
	<path d="M0 8a8 8 0 0 1 8-8h${width - 16}a8 8 0 0 1 8 8v8H0Z" fill="${c.accent}"/>
	<circle cx="11" cy="8" r="3" fill="#ff5f57"/><circle cx="21" cy="8" r="3" fill="#febc2e"/><circle cx="31" cy="8" r="3" fill="#28c840"/>
	${text("$ views --total", 10, 32, prompt, c.label)}
	${text(value, 10, 51, style, c.fg)}
	<rect x="${r1(14 + textWidth(value, style.font, style.size))}" y="39" width="8" height="14" fill="${c.fg}" fill-opacity=".6"/>
</svg>`;
}

function json(count: number, c: Colors): string {
	const size = 13;
	const font = { font: "mono" as const, size, weight: 500 };
	const parts: [string, string][] = [
		["{ ", c.label],
		['"views"', c.accent],
		[": ", c.label],
		[String(count), c.fg],
		[" }", c.label],
	];
	let x = 12;
	const spans = parts
		.map(([value, fill]) => {
			const out = text(value, x, 22, font, fill);
			x += textWidth(value, "mono", size);
			return out;
		})
		.join("");
	const width = Math.round(x + 12);
	return `${open(width, 32, count)}
	<rect width="${width}" height="32" rx="6" fill="${c.bg}"/>
	${spans}
</svg>`;
}

function thermometer(count: number, c: Colors): string {
	const { share } = milestone(count);
	const value = grouped(count);
	const style = { font: "rounded" as const, size: 16, weight: 800 };
	const width = Math.round(100 + textWidth(value, style.font, style.size) + 14);
	return `${open(width, 36, count)}
	<rect width="${width}" height="36" rx="18" fill="${c.bg}"/>
	<rect x="24" y="14" width="64" height="8" rx="4" fill="none" stroke="${c.label}" stroke-opacity=".5" stroke-width="1.5"/>
	<rect x="24" y="15.5" width="${r1(Math.max(6, 62 * share))}" height="5" rx="2.5" fill="${c.accent}"/>
	<circle cx="20" cy="18" r="8" fill="${c.accent}"/>
	<circle cx="20" cy="18" r="8" fill="none" stroke="${c.label}" stroke-opacity=".5" stroke-width="1.5"/>
	${text(value, 98, 24, style, c.fg)}
</svg>`;
}

function coin(count: number, c: Colors): string {
	const value = formatCount(count, "compact");
	const size = value.length > 3 ? 11 : 14;
	const valueW = textWidth(value, "serif", size);
	const labelW = textWidth("VIEWS", "serif", 6.5, 1.2);
	return `${open(60, 60, count)}
	<circle cx="30" cy="30" r="29" fill="${c.accent}"/>
	<circle cx="30" cy="30" r="27" fill="none" stroke="${c.accent2}" stroke-width="2" stroke-dasharray="1.5 1.6"/>
	<circle cx="30" cy="30" r="22" fill="${c.bg}"/>
	${icon("star", 26, 12, 8, c.accent2)}
	${text(value, 30 - valueW / 2, 30 + size * 0.36, { font: "serif", size, weight: 700 }, c.fg)}
	${text("VIEWS", 30 - labelW / 2, 45, { font: "serif", size: 6.5, weight: 700, spacing: 1.2 }, c.label)}
</svg>`;
}

function polaroid(count: number, c: Colors): string {
	const value = grouped(count);
	const style = { font: "hand" as const, size: 13, weight: 700 };
	const caption = `${value} views`;
	const captionW = textWidth(caption, style.font, style.size);
	const width = Math.round(Math.max(76, captionW + 20));
	return `${open(width, 82, count)}
	<rect x=".5" y=".5" width="${width - 1}" height="81" rx="2" fill="${c.bg}" stroke="${c.label}" stroke-opacity=".25"/>
	<rect x="7" y="7" width="${width - 14}" height="50" fill="${c.accent}"/>
	${icon("eye", width / 2 - 13, 19, 26, c.accent2)}
	${text(caption, (width - captionW) / 2, 73, style, c.fg)}
</svg>`;
}

export const WIDGETS: Widget[] = [
	{
		name: "gauge",
		title: "Gauge",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#1c1714", accent: "#f0662e", label: "#8a8178" },
		render: gauge,
	},
	{
		name: "ring",
		title: "Ring",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#f5f3ff", fg: "#4c1d95", accent: "#8b5cf6", label: "#6d28d9" },
		render: ring,
	},
	{
		name: "progress",
		title: "Progress",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#0f172a", accent: "#10b981", label: "#64748b" },
		render: progress,
	},
	{
		name: "battery",
		title: "Battery",
		category: "Widgets",
		tone: "dark",
		colors: { bg: "#111827", fg: "#f9fafb", accent: "#84cc16", label: "#9ca3af" },
		render: battery,
	},
	{
		name: "calendar",
		title: "Calendar",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#1f2937", accent: "#ef4444", label: "#9ca3af" },
		render: calendar,
	},
	{
		name: "plate",
		title: "License plate",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#fbfbf3", fg: "#1e3a8a", accent: "#1e3a8a", label: "#b91c1c" },
		render: plate,
	},
	{
		name: "barcode",
		title: "Barcode",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#111111", label: "#333333" },
		render: barcode,
	},
	{
		name: "stamp",
		title: "Postage stamp",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#fdf6e3", fg: "#7f1d1d", accent: "#b45309", label: "#92400e" },
		render: stamp,
	},
	{
		name: "receipt",
		title: "Receipt",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#27272a", accent: "#16a34a", label: "#71717a" },
		render: receipt,
	},
	{
		name: "sticky-note",
		title: "Sticky note",
		category: "Widgets",
		tone: "light",
		colors: {
			bg: "#fde68a",
			fg: "#422006",
			accent: "#a5b4fc",
			accent2: "#f59e0b",
			label: "#92400e",
		},
		render: sticky,
	},
	{
		name: "console",
		title: "Console",
		category: "Widgets",
		tone: "dark",
		colors: { bg: "#1e1e2e", fg: "#cdd6f4", accent: "#313244", label: "#a6e3a1" },
		render: consoleWindow,
	},
	{
		name: "json",
		title: "JSON",
		category: "Widgets",
		tone: "dark",
		colors: { bg: "#282c34", fg: "#d19a66", accent: "#98c379", label: "#abb2bf" },
		render: json,
	},
	{
		name: "thermometer",
		title: "Thermometer",
		category: "Widgets",
		tone: "light",
		colors: { bg: "#fff1f2", fg: "#881337", accent: "#e11d48", label: "#9f1239" },
		render: thermometer,
	},
	{
		name: "coin",
		title: "Coin",
		category: "Widgets",
		tone: "light",
		colors: {
			bg: "#fde68a",
			fg: "#713f12",
			accent: "#f59e0b",
			accent2: "#b45309",
			label: "#92400e",
		},
		render: coin,
	},
	{
		name: "polaroid",
		title: "Polaroid",
		category: "Widgets",
		tone: "light",
		colors: {
			bg: "#ffffff",
			fg: "#1f2937",
			accent: "#bfdbfe",
			accent2: "#1d4ed8",
			label: "#9ca3af",
		},
		render: polaroid,
	},
];
