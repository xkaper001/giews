/**
 * The pieces badge designs are built from: fonts, number formats, icons,
 * digit styles, outlines and decorations. Everything here returns SVG
 * markup as a string, and every colour it draws with comes from the caller.
 */

export const FONTS = {
	sans: "Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
	mono: "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
	serif: "Georgia,Cambria,Times New Roman,serif",
	rounded: "ui-rounded,SF Pro Rounded,Nunito,Varela Round,Arial Rounded MT Bold,sans-serif",
	condensed: "Arial Narrow,Roboto Condensed,Helvetica Neue,Arial,sans-serif",
	slab: "Rockwell,Roboto Slab,Courier New,serif",
	display: "Impact,Anton,Haettenschweiler,Arial Black,sans-serif",
	hand: "Comic Sans MS,Chalkboard SE,Comic Neue,cursive",
	geometric: "Futura,Century Gothic,Avenir Next,Avenir,sans-serif",
	typewriter: "Courier New,Courier,monospace",
} as const;

export type Font = keyof typeof FONTS;

// Rough width of a digit in each font, as a share of the font size. Text is
// drawn with textLength set to the estimate, so layouts hold in any font.
const DIGIT_WIDTH: Record<Font, number> = {
	sans: 0.62,
	mono: 0.6,
	serif: 0.64,
	rounded: 0.6,
	condensed: 0.46,
	slab: 0.62,
	display: 0.5,
	hand: 0.6,
	geometric: 0.6,
	typewriter: 0.6,
};

const MONOSPACED = new Set<Font>(["mono", "typewriter"]);

export function textWidth(text: string, font: Font, size: number, spacing = 0): number {
	const digit = DIGIT_WIDTH[font];
	let em = 0;
	for (const ch of text) {
		if (MONOSPACED.has(font)) em += 0.6;
		else if (/[0-9]/.test(ch)) em += digit;
		else if (/[A-Z]/.test(ch)) em += digit * 1.12;
		else if (/[a-z]/.test(ch)) em += digit * 0.92;
		else if (ch === " ") em += 0.28;
		else em += 0.34;
	}
	return em * size + spacing * Math.max(0, Array.from(text).length - 1);
}

export function escapeXml(value: string): string {
	return value.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export interface TextStyle {
	font: Font;
	size: number;
	weight?: number;
	italic?: boolean;
	/** Extra space between letters, in pixels. */
	spacing?: number;
}

/** One line of text whose left edge is at x and baseline at y. */
export function text(
	value: string,
	x: number,
	y: number,
	style: TextStyle,
	fill: string,
	extra = "",
): string {
	const width = textWidth(value, style.font, style.size, style.spacing ?? 0);
	const attrs = [
		`x="${r1(x)}"`,
		`y="${r1(y)}"`,
		`fill="${fill}"`,
		`font-family="${FONTS[style.font]}"`,
		`font-size="${style.size}"`,
		style.weight ? `font-weight="${style.weight}"` : "",
		style.italic ? `font-style="italic"` : "",
		style.font === "condensed" ? `font-stretch="condensed"` : "",
		`textLength="${r1(width)}"`,
		// Narrow faces are often missing, so squeeze whatever font stands in for them.
		`lengthAdjust="${style.font === "condensed" || style.font === "display" ? "spacingAndGlyphs" : "spacing"}"`,
		extra,
	].filter(Boolean);
	return `<text ${attrs.join(" ")}>${escapeXml(value)}</text>`;
}

/** Number formats. */
export type Format = "group" | "plain" | "pad" | "compact" | "spaced" | "hex";

export function formatCount(count: number, format: Format, places = 7): string {
	switch (format) {
		case "group":
			return count.toLocaleString("en-US");
		case "plain":
			return String(count);
		case "pad":
			return String(count).padStart(places, "0");
		case "spaced":
			return count.toLocaleString("en-US").replaceAll(",", " ");
		case "hex":
			return `0x${count.toString(16).toUpperCase().padStart(4, "0")}`;
		case "compact": {
			const units: [number, string][] = [
				[1e9, "B"],
				[1e6, "M"],
				[1e3, "K"],
			];
			for (const [size, unit] of units) {
				if (count >= size) {
					const value = count / size;
					const shown = value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10;
					return `${shown}${unit}`;
				}
			}
			return String(count);
		}
	}
}

// Icons, drawn in a 16 by 16 box.
const ICONS = {
	eye: (c: string) =>
		`<path d="M1 8s2.6-4.8 7-4.8S15 8 15 8s-2.6 4.8-7 4.8S1 8 1 8Z" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="8" cy="8" r="2.2" fill="${c}"/>`,
	star: (c: string) =>
		`<path d="M8 1.2l2 4.3 4.7.6-3.4 3.3.9 4.7L8 11.8l-4.2 2.3.9-4.7-3.4-3.3 4.7-.6Z" fill="${c}"/>`,
	heart: (c: string) =>
		`<path d="M8 14.2S1.6 10.4 1.6 5.9A3.3 3.3 0 0 1 8 4.4a3.3 3.3 0 0 1 6.4 1.5C14.4 10.4 8 14.2 8 14.2Z" fill="${c}"/>`,
	flame: (c: string) =>
		`<path d="M8.2 1c.6 3 4.3 4.4 4.3 8.6A4.5 4.5 0 0 1 3.5 9.8c0-2 1.1-3.1 1.9-4 .2 1.4.9 2.2 1.7 2.5C7.4 5.6 7 3.1 8.2 1Z" fill="${c}"/>`,
	bolt: (c: string) => `<path d="M9.6 1 3 9.2h4.3L6.4 15 13 6.8H8.7L9.6 1Z" fill="${c}"/>`,
	bars: (c: string) =>
		`<rect x="2" y="8.5" width="3" height="5.5" rx=".8" fill="${c}"/><rect x="6.5" y="5" width="3" height="9" rx=".8" fill="${c}"/><rect x="11" y="2" width="3" height="12" rx=".8" fill="${c}"/>`,
	user: (c: string) =>
		`<circle cx="8" cy="5" r="3.2" fill="${c}"/><path d="M2.2 14.6a5.8 5.8 0 0 1 11.6 0Z" fill="${c}"/>`,
	sparkle: (c: string) =>
		`<path d="M8 1l1.7 4.6L14.5 7.5 9.7 9.3 8 14l-1.7-4.7L1.5 7.5l4.8-1.9Z" fill="${c}"/>`,
	crown: (c: string) =>
		`<path d="M1.6 12 1 4.2l3.9 3.1L8 2.4l3.1 4.9L15 4.2 14.4 12Z" fill="${c}"/><rect x="1.6" y="12.8" width="12.8" height="1.8" rx=".6" fill="${c}"/>`,
	trophy: (c: string) =>
		`<path d="M4.4 1.6h7.2v4a3.6 3.6 0 0 1-7.2 0Z M7 9.6h2v2.4h2.6v2.2H4.4V12H7Z" fill="${c}"/><path d="M4.4 3H2.2v1.4a2.6 2.6 0 0 0 2.6 2.6M11.6 3h2.2v1.4a2.6 2.6 0 0 1-2.6 2.6" fill="none" stroke="${c}" stroke-width="1.3"/>`,
	globe: (c: string) =>
		`<g fill="none" stroke="${c}" stroke-width="1.3"><circle cx="8" cy="8" r="6.4"/><ellipse cx="8" cy="8" rx="2.8" ry="6.4"/><path d="M1.6 8h12.8M2.8 4.6h10.4M2.8 11.4h10.4"/></g>`,
	pulse: (c: string) =>
		`<path d="M1 8.6h3.1l1.8-4.8 2.7 8.4 2.1-5.8 1.1 2.2H15" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
	hash: (c: string) =>
		`<path d="M6 1.8 4.6 14.2M11.4 1.8 10 14.2M2.2 5.6h12M1.6 10.4h12" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
	dot: (c: string) => `<circle cx="8" cy="8" r="4" fill="${c}"/>`,
	rocket: (c: string) =>
		`<path d="M9.6 2.2c2.2-.9 3.7-.9 4.2-.4.5.5.5 2-.4 4.2l-3.9 3.9-3.6-3.6Z M5.9 6.3 3.6 6 1.8 7.8l2.9.9Z M9.7 10.1l.3 2.3-1.8 1.8-.9-2.9Z M4.8 10.2 3 13l2.8-1.8Z" fill="${c}"/>`,
} as const;

export type Icon = keyof typeof ICONS;

/** An icon in a box `size` pixels square, top-left at x, y. */
export function icon(name: Icon, x: number, y: number, size: number, color: string): string {
	const scale = r1(size / 16);
	return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${scale})">${ICONS[name](color)}</g>`;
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

/** Seven-segment digits, `height` tall, with the unlit segments faintly shown. */
export function segmentDigits(digits: string, x: number, y: number, height: number, color: string) {
	const w = r1(height * 0.56);
	const t = r1(Math.max(2, height * 0.13));
	const step = w + r1(height * 0.26);
	const half = height / 2;
	const svg = Array.from(digits)
		.map((digit, i) => {
			const dx = x + i * step;
			const on = SEGMENTS[Number(digit)] ?? "";
			const parts: [string, number, number, number, number][] = [
				["a", dx + t * 0.7, y, w - t * 1.4, t],
				["b", dx + w - t, y + t * 0.7, t, half - t * 1.1],
				["c", dx + w - t, y + half + t * 0.4, t, half - t * 1.1],
				["d", dx + t * 0.7, y + height - t, w - t * 1.4, t],
				["e", dx, y + half + t * 0.4, t, half - t * 1.1],
				["f", dx, y + t * 0.7, t, half - t * 1.1],
				["g", dx + t * 0.7, y + half - t / 2, w - t * 1.4, t],
			];
			return parts
				.map(
					([name, px, py, pw, ph]) =>
						`<rect x="${r1(px)}" y="${r1(py)}" width="${r1(pw)}" height="${r1(ph)}" rx="${r1(t / 2.5)}" fill="${color}" fill-opacity="${on.includes(name) ? 1 : 0.1}"/>`,
				)
				.join("");
		})
		.join("");
	return { svg, width: r1(digits.length * step - (step - w)) };
}

// 5 by 7 dot matrix digits, one string of five bits per row.
const MATRIX = [
	["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
	["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
	["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
	["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
	["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
	["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
	["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
	["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
	["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
	["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
];

/** Dot matrix digits: round dots on a `pitch` grid, unlit dots faintly shown. */
export function matrixDigits(digits: string, x: number, y: number, pitch: number, color: string) {
	const radius = r1(pitch * 0.4);
	const dots: string[] = [];
	Array.from(digits).forEach((digit, i) => {
		const rows = MATRIX[Number(digit)] ?? MATRIX[0]!;
		rows.forEach((row, ry) => {
			Array.from(row).forEach((bit, rx) => {
				const cx = r1(x + (i * 6 + rx) * pitch + pitch / 2);
				const cy = r1(y + ry * pitch + pitch / 2);
				dots.push(
					`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}"${bit === "1" ? "" : ` fill-opacity=".12"`}/>`,
				);
			});
		});
	});
	return { svg: dots.join(""), width: r1((digits.length * 6 - 1) * pitch), height: 7 * pitch };
}

// 3 by 5 pixel font.
const PIXELS = [
	["111", "101", "101", "101", "111"],
	["010", "110", "010", "010", "111"],
	["111", "001", "111", "100", "111"],
	["111", "001", "111", "001", "111"],
	["101", "101", "111", "001", "001"],
	["111", "100", "111", "001", "111"],
	["111", "100", "111", "101", "111"],
	["111", "001", "010", "010", "010"],
	["111", "101", "111", "101", "111"],
	["111", "101", "111", "001", "111"],
];

/** Chunky pixel digits made of squares, `pixel` pixels each. */
export function pixelDigits(digits: string, x: number, y: number, pixel: number, color: string) {
	const squares: string[] = [];
	Array.from(digits).forEach((digit, i) => {
		const rows = PIXELS[Number(digit)] ?? PIXELS[0]!;
		rows.forEach((row, ry) => {
			Array.from(row).forEach((bit, rx) => {
				if (bit !== "1") return;
				squares.push(
					`<rect x="${r1(x + (i * 4 + rx) * pixel)}" y="${r1(y + ry * pixel)}" width="${pixel}" height="${pixel}" fill="${color}"/>`,
				);
			});
		});
	});
	return { svg: squares.join(""), width: r1((digits.length * 4 - 1) * pixel), height: 5 * pixel };
}

/** Outline shapes a badge can take. */
export type Shape =
	| "rect"
	| "round"
	| "pill"
	| "ticket"
	| "tag"
	| "arrow"
	| "chevron"
	| "slant"
	| "hex"
	| "banner"
	| "notch"
	| "leaf"
	| "bubble"
	| "none";

/** Extra room a shape needs on its left and right for points and notches. */
export function shapeInset(shape: Shape, h: number): [number, number] {
	switch (shape) {
		case "pill":
			return [h * 0.22, h * 0.22];
		case "ticket":
			return [h * 0.2, h * 0.2];
		case "tag":
			return [h * 0.62, 0];
		case "arrow":
			return [0, h * 0.42];
		case "chevron":
		case "banner":
			return [h * 0.36, h * 0.36];
		case "slant":
		case "hex":
			return [h * 0.3, h * 0.3];
		case "notch":
		case "leaf":
			return [h * 0.12, h * 0.12];
		default:
			return [0, 0];
	}
}

/** Height of the tail under a speech bubble. */
export const BUBBLE_TAIL = 7;

/** The outline of a shape as path data. */
export function shapePath(shape: Shape, x: number, y: number, w: number, h: number, r = 8): string {
	const X = r1(x);
	const Y = r1(y);
	const R = r1(x + w);
	const B = r1(y + h);
	const mid = r1(y + h / 2);
	const rounded = (rad: number, bottom = B) => {
		const q = r1(Math.min(rad, h / 2, w / 2));
		if (q <= 0) return `M${X} ${Y}H${R}V${bottom}H${X}Z`;
		return `M${r1(X + q)} ${Y}H${r1(R - q)}A${q} ${q} 0 0 1 ${R} ${r1(Y + q)}V${r1(bottom - q)}A${q} ${q} 0 0 1 ${r1(R - q)} ${bottom}H${r1(X + q)}A${q} ${q} 0 0 1 ${X} ${r1(bottom - q)}V${r1(Y + q)}A${q} ${q} 0 0 1 ${r1(X + q)} ${Y}Z`;
	};
	switch (shape) {
		case "rect":
			return rounded(Math.min(r, 3));
		case "round":
			return rounded(r);
		case "pill":
			return rounded(h / 2);
		case "ticket": {
			const n = r1(h * 0.17);
			const q = 5;
			return `M${X + q} ${Y}H${R - q}A${q} ${q} 0 0 1 ${R} ${Y + q}V${r1(mid - n)}A${n} ${n} 0 0 0 ${R} ${r1(mid + n)}V${B - q}A${q} ${q} 0 0 1 ${R - q} ${B}H${X + q}A${q} ${q} 0 0 1 ${X} ${B - q}V${r1(mid + n)}A${n} ${n} 0 0 0 ${X} ${r1(mid - n)}V${Y + q}A${q} ${q} 0 0 1 ${X + q} ${Y}Z`;
		}
		case "tag": {
			const p = r1(x + h * 0.42);
			const hole = r1(h * 0.09);
			const hx = r1(x + h * 0.36);
			return `M${p} ${Y}H${R - 4}A4 4 0 0 1 ${R} ${Y + 4}V${B - 4}A4 4 0 0 1 ${R - 4} ${B}H${p}L${X} ${mid}Z M${r1(hx - hole)} ${mid}a${hole} ${hole} 0 1 0 ${r1(hole * 2)} 0a${hole} ${hole} 0 1 0 ${r1(-hole * 2)} 0Z`;
		}
		case "arrow": {
			const p = r1(R - h * 0.42);
			return `M${X + 6} ${Y}H${p}L${R} ${mid}L${p} ${B}H${X + 6}A6 6 0 0 1 ${X} ${B - 6}V${Y + 6}A6 6 0 0 1 ${X + 6} ${Y}Z`;
		}
		case "chevron": {
			const p = r1(h * 0.36);
			return `M${X} ${Y}H${r1(R - p)}L${R} ${mid}L${r1(R - p)} ${B}H${X}L${r1(X + p)} ${mid}Z`;
		}
		case "banner": {
			const p = r1(h * 0.32);
			return `M${X} ${Y}H${R}L${r1(R - p)} ${mid}L${R} ${B}H${X}L${r1(X + p)} ${mid}Z`;
		}
		case "slant": {
			const p = r1(h * 0.3);
			return `M${r1(X + p)} ${Y}H${R}L${r1(R - p)} ${B}H${X}Z`;
		}
		case "hex": {
			const p = r1(h * 0.3);
			return `M${r1(X + p)} ${Y}H${r1(R - p)}L${R} ${mid}L${r1(R - p)} ${B}H${r1(X + p)}L${X} ${mid}Z`;
		}
		case "notch": {
			const c = r1(h * 0.26);
			return `M${r1(X + c)} ${Y}H${r1(R - c)}L${R} ${r1(Y + c)}V${r1(B - c)}L${r1(R - c)} ${B}H${r1(X + c)}L${X} ${r1(B - c)}V${r1(Y + c)}Z`;
		}
		case "leaf": {
			const big = r1(h / 2);
			const s = 3;
			return `M${r1(X + big)} ${Y}H${R - s}A${s} ${s} 0 0 1 ${R} ${Y + s}V${r1(B - big)}A${big} ${big} 0 0 1 ${r1(R - big)} ${B}H${X + s}A${s} ${s} 0 0 1 ${X} ${B - s}V${r1(Y + big)}A${big} ${big} 0 0 1 ${r1(X + big)} ${Y}Z`;
		}
		case "bubble": {
			const bottom = r1(B - BUBBLE_TAIL);
			const body = rounded(r, bottom).replace(/Z$/, "");
			const tx = r1(X + 16);
			return `${body}Z M${tx} ${r1(bottom - 1)}L${r1(tx + 2)} ${B}L${r1(tx + 11)} ${r1(bottom - 1)}Z`;
		}
		case "none":
			return "";
	}
}

/** Small fixed scatter, so confetti and sparkles land in the same places every time. */
export function scatter(count: number, w: number, h: number, seed: number): [number, number][] {
	const points: [number, number][] = [];
	let s = seed;
	const next = () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
	for (let i = 0; i < count; i++) points.push([r1(next() * w), r1(next() * h)]);
	return points;
}

export { r1 };
