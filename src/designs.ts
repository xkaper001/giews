/**
 * Composed badge designs. Each design is a recipe: an outline shape, a way of
 * drawing the digits, a typeface, where the label sits, an icon and a few
 * decorations. `compose` turns a recipe, a set of colours and a count into SVG.
 *
 * Colour slots, as every design uses them:
 *   bg      the badge's fill (and the start of a gradient fill)
 *   fg      the digits
 *   accent  outlines, icons, bars, digit cells and the split label's panel
 *   accent2 gradient ends, patterns, shadows and the edges of digit cells
 *   label   the label text
 */
import type { Colors, Tone } from "./colors.ts";
import {
	BUBBLE_TAIL,
	type Font,
	type Format,
	type Icon,
	type Shape,
	type TextStyle,
	formatCount,
	icon,
	matrixDigits,
	pixelDigits,
	r1,
	scatter,
	segmentDigits,
	shapeInset,
	shapePath,
	text,
	textWidth,
} from "./parts.ts";

type LabelPos = "left" | "right" | "top" | "bottom" | "split" | "sentence";

interface Label {
	text: string;
	pos: LabelPos;
	/** For sentence labels: the words after the number. */
	suffix?: string;
	style?: Partial<TextStyle>;
}

type Cell = "odo" | "flip" | "tile" | "key" | "nixie" | "circle" | "box" | "slot";

type Digits =
	| { kind: "text"; style: TextStyle; format?: Format; places?: number }
	| { kind: "segment"; size: number; places?: number }
	| { kind: "matrix"; pitch: number; places?: number }
	| { kind: "pixel"; pixel: number; places?: number }
	| { kind: "cells"; cell: Cell; style: TextStyle; places?: number };

type Deco =
	| "stripes"
	| "dots"
	| "grid"
	| "scanlines"
	| "wave"
	| "shine"
	| "sparkles"
	| "confetti"
	| "corners"
	| "bevel"
	| "edge"
	| "underline"
	| "hardShadow"
	| "softShadow"
	| "glow"
	| "gradText";

export interface Design {
	name: string;
	title: string;
	category: string;
	tone: Tone;
	/** Default colours, one for each slot the design uses. */
	colors: Partial<Colors>;
	/** Height of the badge body, in pixels. */
	h?: number;
	shape: Shape;
	/** Corner radius, for round shapes. */
	r?: number;
	fill?: "solid" | "lgrad" | "vgrad";
	stroke?: "thin" | "thick" | "dashed" | "double";
	icon?: Icon;
	iconStyle?: "plain" | "disc" | "ring";
	label?: Label;
	digits: Digits;
	deco?: Deco[];
}

interface Block {
	w: number;
	h: number;
	draw(x: number, top: number): string;
}

const CAP = 0.72;

function textBlock(value: string, style: TextStyle, fill: string, extra = ""): Block {
	const capHeight = style.size * CAP;
	return {
		w: textWidth(value, style.font, style.size, style.spacing ?? 0),
		h: capHeight,
		draw: (x, top) => text(value, x, top + capHeight, style, fill, extra),
	};
}

function digitString(count: number, places: number | undefined) {
	return places ? String(count).padStart(places, "0") : String(count);
}

function cellBlock(
	design: Design,
	digits: Digits & { kind: "cells" },
	count: number,
	c: Colors,
	glow: boolean,
): Block {
	const chars = Array.from(digitString(count, digits.places ?? 6));
	const { style, cell } = digits;
	const round = cell === "circle";
	const cw = round ? style.size + 8 : Math.round(style.size * 0.72 + 8);
	const ch = round ? cw : Math.round(style.size + 10);
	const gap = cell === "key" ? 4 : 3;
	const filter = glow ? `filter="url(#f)"` : "";
	return {
		w: chars.length * (cw + gap) - gap,
		h: ch,
		draw: (x, top) =>
			chars
				.map((digit, i) => {
					const cx = x + i * (cw + gap);
					const dw = textWidth(digit, style.font, style.size);
					const glyph = (dy = 0) =>
						text(
							digit,
							cx + (cw - dw) / 2,
							top + ch / 2 + style.size * 0.36 + dy,
							style,
							c.fg,
							filter,
						);
					switch (cell) {
						case "odo":
							return `<rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${ch}" rx="3" fill="${c.accent}"/>${glyph()}<rect x="${r1(cx)}" y="${r1(top + ch / 2)}" width="${cw}" height="1" fill="#000" fill-opacity=".18"/>`;
						case "flip":
							return `<rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${ch}" rx="4" fill="${c.accent}"/><rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${r1(ch / 2)}" rx="4" fill="#fff" fill-opacity=".06"/>${glyph()}<rect x="${r1(cx)}" y="${r1(top + ch / 2 - 0.6)}" width="${cw}" height="1.2" fill="${c.bg}"/>`;
						case "tile":
							return `<rect x="${r1(cx)}" y="${r1(top + 2)}" width="${cw}" height="${ch}" rx="5" fill="${c.accent2}"/><rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${ch}" rx="5" fill="${c.accent}"/>${glyph()}`;
						case "key":
							return `<rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${ch}" rx="5" fill="${c.accent2}"/><rect x="${r1(cx + 2)}" y="${r1(top + 1)}" width="${cw - 4}" height="${ch - 5}" rx="4" fill="${c.accent}"/>${glyph(-2)}`;
						case "nixie":
							return `<rect x="${r1(cx)}" y="${r1(top)}" width="${cw}" height="${ch}" rx="${r1(cw / 2.4)}" fill="${c.accent}" stroke="${c.accent2}" stroke-opacity=".7"/>${glyph()}`;
						case "circle":
							return `<circle cx="${r1(cx + cw / 2)}" cy="${r1(top + ch / 2)}" r="${r1(cw / 2)}" fill="${c.accent}"/>${glyph()}`;
						case "box":
							return `<rect x="${r1(cx + 0.7)}" y="${r1(top + 0.7)}" width="${cw - 1.4}" height="${ch - 1.4}" rx="3" fill="none" stroke="${c.accent}" stroke-width="1.4"/>${glyph()}`;
						case "slot":
							return `${glyph(-2)}<rect x="${r1(cx + 1)}" y="${r1(top + ch - 2.5)}" width="${cw - 2}" height="2.5" rx="1.2" fill="${c.accent}"/>`;
					}
				})
				.join(""),
	};
}

function digitsBlock(design: Design, count: number, c: Colors, decos: Set<Deco>): Block {
	const d = design.digits;
	const glow = decos.has("glow");
	switch (d.kind) {
		case "text": {
			const fill = decos.has("gradText") ? "url(#t)" : c.fg;
			return textBlock(
				formatCount(count, d.format ?? "group", d.places),
				d.style,
				fill,
				glow ? `filter="url(#f)"` : "",
			);
		}
		case "segment": {
			const digits = digitString(count, d.places ?? 6);
			const probe = segmentDigits(digits, 0, 0, d.size, c.fg);
			return {
				w: probe.width,
				h: d.size,
				draw: (x, top) => {
					const svg = segmentDigits(digits, x, top, d.size, c.fg).svg;
					return glow ? `<g filter="url(#f)">${svg}</g>` : svg;
				},
			};
		}
		case "matrix": {
			const digits = digitString(count, d.places);
			const probe = matrixDigits(digits, 0, 0, d.pitch, c.fg);
			return {
				w: probe.width,
				h: probe.height,
				draw: (x, top) => {
					const svg = matrixDigits(digits, x, top, d.pitch, c.fg).svg;
					return glow ? `<g filter="url(#f)">${svg}</g>` : svg;
				},
			};
		}
		case "pixel": {
			const digits = digitString(count, d.places);
			const probe = pixelDigits(digits, 0, 0, d.pixel, c.fg);
			return {
				w: probe.width,
				h: probe.height,
				draw: (x, top) => pixelDigits(digits, x, top, d.pixel, c.fg).svg,
			};
		}
		case "cells":
			return cellBlock(design, d, count, c, glow);
	}
}

function labelStyle(design: Design, label: Label, h: number): TextStyle {
	const base: Font =
		design.digits.kind === "text" || design.digits.kind === "cells"
			? design.digits.style.font
			: "mono";
	const upper = label.text === label.text.toUpperCase();
	return {
		font: base,
		size: Math.max(8, Math.round(h * 0.28)),
		weight: 600,
		spacing: upper ? 1.2 : 0,
		...label.style,
	};
}

function iconBlock(design: Design, h: number, c: Colors): Block | null {
	if (!design.icon) return null;
	const name = design.icon;
	if (design.iconStyle === "disc" || design.iconStyle === "ring") {
		const d = Math.round(h * 0.64);
		const inner = Math.round(d * 0.56);
		return {
			w: d,
			h: d,
			draw: (x, top) =>
				(design.iconStyle === "disc"
					? `<circle cx="${r1(x + d / 2)}" cy="${r1(top + d / 2)}" r="${r1(d / 2)}" fill="${c.accent}"/>`
					: `<circle cx="${r1(x + d / 2)}" cy="${r1(top + d / 2)}" r="${r1(d / 2 - 0.8)}" fill="none" stroke="${c.accent}" stroke-width="1.4"/>`) +
				icon(
					name,
					x + (d - inner) / 2,
					top + (d - inner) / 2,
					inner,
					design.iconStyle === "disc" ? c.bg : c.accent,
				),
		};
	}
	const size = Math.round(h * 0.44);
	return { w: size, h: size, draw: (x, top) => icon(name, x, top, size, c.accent) };
}

function row(blocks: Block[], gap: number): Block {
	const w = blocks.reduce((sum, b) => sum + b.w, 0) + gap * Math.max(0, blocks.length - 1);
	const h = Math.max(...blocks.map((b) => b.h));
	return {
		w,
		h,
		draw: (x, top) => {
			let cursor = x;
			return blocks
				.map((b) => {
					const out = b.draw(cursor, top + (h - b.h) / 2);
					cursor += b.w + gap;
					return out;
				})
				.join("");
		},
	};
}

function column(first: Block, second: Block, gap: number): Block {
	return {
		w: Math.max(first.w, second.w),
		h: first.h + gap + second.h,
		draw: (x, top) => first.draw(x, top) + second.draw(x, top + first.h + gap),
	};
}

/** Draws a design. */
export function compose(design: Design, c: Colors, count: number): string {
	const h = design.h ?? 36;
	const decos = new Set(design.deco ?? []);
	const bodyH = design.shape === "bubble" ? h - BUBBLE_TAIL : h;
	const pad = Math.round(bodyH * 0.34);
	const gap = Math.round(bodyH * 0.22);
	const sw =
		{ thin: 1.2, thick: 2.4, dashed: 1.4, double: 1.2 }[design.stroke ?? "thin"] *
		(design.stroke ? 1 : 0);
	const hard = decos.has("hardShadow") ? 3 : 0;
	const soft = decos.has("softShadow") ? 6 : 0;
	const [extL, extR] = shapeInset(design.shape, bodyH);

	const digits = digitsBlock(design, count, c, decos);
	const ic = iconBlock(design, bodyH, c);
	const label = design.label;
	const lStyle = label ? labelStyle(design, label, bodyH) : null;
	const labelBlock = (value: string) => textBlock(value, lStyle!, c.label);

	let left: Block | null = null; // the split label's panel, if any
	let content: Block;
	if (!label) {
		content = row(
			[ic, digits].filter((b): b is Block => b !== null),
			gap,
		);
	} else if (label.pos === "split") {
		left = row(
			[ic, labelBlock(label.text)].filter((b): b is Block => b !== null),
			Math.round(gap * 0.7),
		);
		content = digits;
	} else if (label.pos === "sentence") {
		const words = Math.max(5, Math.round(bodyH * 0.2));
		const parts = [
			label.text ? labelBlock(label.text) : null,
			digits,
			label.suffix ? labelBlock(label.suffix) : null,
		];
		content = row(
			[
				ic,
				row(
					parts.filter((b): b is Block => b !== null),
					words,
				),
			].filter((b): b is Block => b !== null),
			gap,
		);
	} else if (label.pos === "top" || label.pos === "bottom") {
		const stackGap = Math.max(3, Math.round(bodyH * 0.1));
		const stack =
			label.pos === "top"
				? column(labelBlock(label.text), digits, stackGap)
				: column(digits, labelBlock(label.text), stackGap);
		content = row(
			[ic, stack].filter((b): b is Block => b !== null),
			gap,
		);
	} else {
		const items =
			label.pos === "left"
				? [ic, labelBlock(label.text), digits]
				: [ic, digits, labelBlock(label.text)];
		content = row(
			items.filter((b): b is Block => b !== null),
			gap,
		);
	}

	const leftW = left ? Math.round(pad + left.w + pad * 0.8) : 0;
	const bodyW = Math.round(extL + leftW + pad + content.w + pad + extR);
	const W = bodyW + soft * 2 + hard;
	const H = h + soft * 2 + hard;
	const ox = soft;
	const oy = soft;
	const cy = oy + bodyH / 2;

	const shape = design.shape;
	const path = shapePath(shape, ox + sw / 2, oy + sw / 2, bodyW - sw, h - sw, design.r ?? 8);
	const evenodd = shape === "tag" ? ` fill-rule="evenodd"` : "";

	const defs: string[] = [];
	const under: string[] = [];
	const over: string[] = [];

	if (design.fill === "lgrad" || design.fill === "vgrad") {
		const dir =
			design.fill === "lgrad" ? `x1="0" x2="1" y1="0" y2="1"` : `x1="0" x2="0" y1="0" y2="1"`;
		defs.push(
			`<linearGradient id="g" ${dir}><stop offset="0" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.accent2}"/></linearGradient>`,
		);
	}
	if (decos.has("gradText")) {
		defs.push(
			`<linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="${c.accent}"/><stop offset="1" stop-color="${c.accent2}"/></linearGradient>`,
		);
	}
	if (decos.has("glow")) {
		defs.push(
			`<filter id="f" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
		);
	}
	if (shape !== "none")
		defs.push(
			`<clipPath id="k"><path d="${path}"${evenodd ? ` clip-rule="evenodd"` : ""}/></clipPath>`,
		);

	const patterns: Partial<Record<Deco, string>> = {
		stripes: `<pattern id="p" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="9" fill="${c.accent2}" fill-opacity=".22"/></pattern>`,
		dots: `<pattern id="p" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.3" fill="${c.accent2}" fill-opacity=".4"/></pattern>`,
		grid: `<pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="${c.accent2}" stroke-opacity=".3" stroke-width=".8"/></pattern>`,
		scanlines: `<pattern id="p" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="${c.accent2}" fill-opacity=".35"/></pattern>`,
	};
	for (const [deco, pattern] of Object.entries(patterns)) {
		if (decos.has(deco as Deco)) {
			defs.push(pattern);
			under.push(`<rect x="${ox}" y="${oy}" width="${bodyW}" height="${h}" fill="url(#p)"/>`);
			break;
		}
	}

	if (left) {
		under.push(
			`<rect x="${ox}" y="${oy}" width="${r1(extL + leftW)}" height="${h}" fill="${c.accent}"/>`,
		);
	}
	if (decos.has("edge"))
		under.push(`<rect x="${ox}" y="${oy}" width="5" height="${h}" fill="${c.accent}"/>`);
	if (decos.has("underline"))
		under.push(
			`<rect x="${ox}" y="${r1(oy + bodyH - 3)}" width="${bodyW}" height="3" fill="${c.accent}"/>`,
		);
	if (decos.has("wave")) {
		const base = oy + bodyH * 0.72;
		let d = `M${ox} ${r1(base)}`;
		for (let x = ox; x < ox + bodyW; x += 24) d += `q6 -5 12 0t12 0`;
		d += `V${oy + h}H${ox}Z`;
		under.push(`<path d="${d}" fill="${c.accent2}" fill-opacity=".3"/>`);
	}
	if (decos.has("shine"))
		under.push(
			`<rect x="${ox}" y="${oy}" width="${bodyW}" height="${r1(bodyH / 2)}" fill="#fff" fill-opacity=".16"/>`,
		);
	if (decos.has("bevel")) {
		under.push(
			`<rect x="${ox}" y="${oy}" width="${bodyW}" height="2" fill="#fff" fill-opacity=".45"/><rect x="${ox}" y="${r1(oy + bodyH - 2.5)}" width="${bodyW}" height="2.5" fill="#000" fill-opacity=".14"/>`,
		);
	}
	// Sparkles and confetti stay in the bands above and below the text.
	const band = (y: number, i: number) =>
		i % 2 === 0 ? oy + 2 + (y % (bodyH * 0.18)) : oy + bodyH * 0.84 + (y % (bodyH * 0.14));
	if (decos.has("sparkles")) {
		scatter(7, bodyW - 12, bodyH, 17).forEach(([x, y], i) => {
			const s = 2.5 + (i % 3);
			const px = r1(ox + 6 + x);
			const py = r1(band(y, i) + s);
			over.push(
				`<path d="M${px} ${r1(py - s)}L${r1(px + s * 0.3)} ${r1(py - s * 0.3)}L${r1(px + s)} ${py}L${r1(px + s * 0.3)} ${r1(py + s * 0.3)}L${px} ${r1(py + s)}L${r1(px - s * 0.3)} ${r1(py + s * 0.3)}L${r1(px - s)} ${py}L${r1(px - s * 0.3)} ${r1(py - s * 0.3)}Z" fill="${c.accent2}" fill-opacity=".85"/>`,
			);
		});
	}
	if (decos.has("confetti")) {
		const colors = [c.accent, c.accent2, c.label];
		scatter(16, bodyW - 8, bodyH, 5).forEach(([x, y], i) => {
			const px = r1(ox + 4 + x);
			const py = r1(band(y, i));
			const fill = colors[i % 3];
			under.push(
				i % 3 === 0
					? `<circle cx="${px}" cy="${r1(py + 1.5)}" r="1.6" fill="${fill}"/>`
					: `<rect x="${px}" y="${py}" width="4" height="2" rx=".6" fill="${fill}" transform="rotate(${(i * 37) % 180} ${r1(px + 2)} ${r1(py + 1)})"/>`,
			);
		});
	}

	const body: string[] = [];
	if (shape !== "none") {
		if (hard)
			body.push(
				`<path d="${path}" fill="${c.accent2}" transform="translate(${hard} ${hard})"${evenodd}/>`,
			);
		if (soft) {
			defs.push(
				`<filter id="s" x="-20%" y="-40%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`,
			);
			body.push(
				`<path d="${path}" fill="#000" fill-opacity=".22" filter="url(#s)" transform="translate(0 2)"${evenodd}/>`,
			);
		}
		const fill = design.fill === "lgrad" || design.fill === "vgrad" ? "url(#g)" : c.bg;
		body.push(`<path d="${path}" fill="${fill}"${evenodd}/>`);
		if (under.length) body.push(`<g clip-path="url(#k)">${under.join("")}</g>`);
		if (design.stroke) {
			const dash = design.stroke === "dashed" ? ` stroke-dasharray="4 3"` : "";
			body.push(`<path d="${path}" fill="none" stroke="${c.accent}" stroke-width="${sw}"${dash}/>`);
			if (design.stroke === "double") {
				const inner = shapePath(
					shape,
					ox + 3.5,
					oy + 3.5,
					bodyW - 7,
					h - 7,
					Math.max(0, (design.r ?? 8) - 3),
				);
				body.push(`<path d="${inner}" fill="none" stroke="${c.accent}" stroke-width=".8"/>`);
			}
		}
		if (decos.has("corners")) {
			const l = 7;
			const i = 4;
			const x0 = ox + i;
			const y0 = oy + i;
			const x1 = ox + bodyW - i;
			const y1 = oy + bodyH - i;
			body.push(
				`<path d="M${x0} ${y0 + l}V${y0}H${x0 + l}M${x1 - l} ${y0}H${x1}V${y0 + l}M${x1} ${r1(y1 - l)}V${r1(y1)}H${x1 - l}M${x0 + l} ${r1(y1)}H${x0}V${r1(y1 - l)}" fill="none" stroke="${c.accent}" stroke-width="1.6"/>`,
			);
		}
	}

	const startX = ox + extL;
	const parts: string[] = [];
	if (left) parts.push(left.draw(startX + pad, cy - left.h / 2));
	parts.push(content.draw(startX + leftW + pad, cy - content.h / 2));

	const aria = `${count.toLocaleString("en-US")} profile views`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">
	<title>${aria}</title>${defs.length ? `\n\t<defs>${defs.join("")}</defs>` : ""}
	${body.join("\n\t")}${over.length ? `\n\t${over.join("")}` : ""}
	${parts.join("")}
</svg>`;
}

// Shorthands for the catalog below.
const T = (
	font: Font,
	size: number,
	weight?: number,
	more: Partial<TextStyle> = {},
): TextStyle => ({
	font,
	size,
	weight,
	...more,
});
const lab = (
	textValue: string,
	pos: LabelPos,
	style?: Partial<TextStyle>,
	suffix?: string,
): Label => ({
	text: textValue,
	pos,
	style,
	suffix,
});

export const DESIGNS: Design[] = [
	// Simple
	{
		name: "tagline",
		title: "Tagline",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#1c1714", accent: "#d8d2ca", label: "#7a6f66" },
		shape: "round",
		stroke: "thin",
		label: lab("Profile views", "left", { font: "sans", size: 12, weight: 500 }),
		digits: { kind: "text", style: T("sans", 17, 700) },
	},
	{
		name: "underline",
		title: "Underline",
		category: "Simple",
		tone: "light",
		colors: { bg: "#fbfaf7", fg: "#111111", accent: "#f0662e", label: "#8a8178" },
		h: 44,
		shape: "rect",
		label: lab("VIEWS", "top", { size: 9, spacing: 2 }),
		digits: { kind: "text", style: T("mono", 18, 700) },
		deco: ["underline"],
	},
	{
		name: "hairline",
		title: "Hairline",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#222222", accent: "#e3e3e3", label: "#999999" },
		h: 48,
		shape: "round",
		r: 10,
		stroke: "thin",
		label: lab("profile views", "bottom", { size: 9, weight: 400, spacing: 0.6 }),
		digits: { kind: "text", style: T("geometric", 20, 300) },
	},
	{
		name: "dot",
		title: "Dot",
		category: "Simple",
		tone: "light",
		colors: { bg: "#f3f4f6", fg: "#111827", accent: "#22c55e", label: "#6b7280" },
		h: 30,
		shape: "pill",
		icon: "dot",
		label: lab("views", "right", { size: 12, weight: 500 }),
		digits: { kind: "text", style: T("sans", 15, 600) },
	},
	{
		name: "sidebar",
		title: "Sidebar",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#0f172a", accent: "#6366f1", label: "#64748b" },
		h: 44,
		shape: "round",
		r: 6,
		label: lab("PROFILE VIEWS", "top", { size: 8.5, weight: 700 }),
		digits: { kind: "text", style: T("sans", 18, 700) },
		deco: ["edge"],
	},
	{
		name: "inline",
		title: "Inline",
		category: "Simple",
		tone: "light",
		colors: { fg: "#1c1714", label: "#6f655d" },
		h: 24,
		shape: "none",
		label: lab("Viewed", "sentence", { weight: 400, size: 15, italic: true }, "times"),
		digits: { kind: "text", style: T("serif", 16, 700, { italic: true }) },
	},
	{
		name: "compact",
		title: "Compact",
		category: "Simple",
		tone: "light",
		colors: { bg: "#eef2ff", fg: "#312e81", accent: "#4f46e5" },
		h: 24,
		shape: "pill",
		icon: "eye",
		iconStyle: "disc",
		digits: { kind: "text", style: T("sans", 13, 700), format: "compact" },
	},
	{
		name: "stacked",
		title: "Stacked",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#1c1714", accent: "#e6ddd3", label: "#8a8178" },
		h: 58,
		shape: "round",
		r: 12,
		stroke: "thin",
		label: lab("PROFILE VIEWS", "top", { font: "sans", size: 9, weight: 700, spacing: 1.5 }),
		digits: { kind: "text", style: T("display", 30) },
	},
	{
		name: "dashed",
		title: "Dashed",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#333333", accent: "#9a9a9a", label: "#777777" },
		shape: "round",
		stroke: "dashed",
		label: lab("views", "right", { size: 11, weight: 400 }),
		digits: { kind: "text", style: T("mono", 16, 600) },
	},
	{
		name: "split-pill",
		title: "Split pill",
		category: "Simple",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#1c1714", accent: "#1c1714", label: "#ffffff" },
		h: 30,
		shape: "pill",
		stroke: "thin",
		label: lab("views", "split", { size: 12, weight: 700 }),
		digits: { kind: "text", style: T("rounded", 15, 800) },
	},
	{
		name: "spaced",
		title: "Spaced",
		category: "Simple",
		tone: "light",
		colors: { bg: "#f5f2ec", fg: "#2b2520", label: "#9a8f84" },
		shape: "rect",
		label: lab("views", "left", { size: 12, weight: 400 }),
		digits: { kind: "text", style: T("geometric", 18, 500), format: "spaced" },
	},
	{
		name: "monoline",
		title: "Monoline",
		category: "Simple",
		tone: "light",
		colors: { bg: "#fafafa", fg: "#18181b", accent: "#d4d4d8", label: "#a1a1aa" },
		h: 30,
		shape: "pill",
		stroke: "thin",
		label: lab("views", "left", { size: 11, weight: 400 }),
		digits: { kind: "text", style: T("mono", 13, 500), format: "plain" },
	},
	{
		name: "ghost",
		title: "Ghost",
		category: "Simple",
		tone: "light",
		colors: { fg: "#1c1714", accent: "#1c1714", label: "#6f655d" },
		h: 30,
		shape: "none",
		icon: "eye",
		label: lab("views", "right", { size: 13, weight: 500 }),
		digits: { kind: "text", style: T("sans", 22, 800) },
	},

	// Bold
	{
		name: "block",
		title: "Block",
		category: "Bold",
		tone: "solid",
		colors: {
			bg: "#ffe14d",
			fg: "#111111",
			accent: "#111111",
			accent2: "#111111",
			label: "#ffe14d",
		},
		h: 38,
		shape: "rect",
		r: 0,
		stroke: "thick",
		label: lab("VIEWS", "split", { font: "display", size: 15, weight: 400, spacing: 1 }),
		digits: { kind: "text", style: T("display", 22) },
		deco: ["hardShadow"],
	},
	{
		name: "brutal",
		title: "Brutal",
		category: "Bold",
		tone: "solid",
		colors: {
			bg: "#ff90e8",
			fg: "#000000",
			accent: "#000000",
			accent2: "#000000",
			label: "#000000",
		},
		shape: "rect",
		stroke: "thick",
		label: lab("VIEWS:", "left", { size: 12, weight: 800 }),
		digits: { kind: "text", style: T("mono", 18, 800) },
		deco: ["hardShadow"],
	},
	{
		name: "sticker",
		title: "Sticker",
		category: "Bold",
		tone: "light",
		colors: {
			bg: "#fff7d6",
			fg: "#3b2f00",
			accent: "#f59e0b",
			accent2: "#3b2f00",
			label: "#a16207",
		},
		h: 40,
		shape: "round",
		r: 14,
		stroke: "thick",
		icon: "star",
		iconStyle: "disc",
		label: lab("views", "right", { size: 12, weight: 700 }),
		digits: { kind: "text", style: T("rounded", 18, 800) },
		deco: ["hardShadow"],
	},
	{
		name: "poster",
		title: "Poster",
		category: "Bold",
		tone: "dark",
		colors: { bg: "#111111", fg: "#ffffff", accent: "#e11d48", label: "#ffffff" },
		h: 38,
		shape: "slant",
		label: lab("PROFILE VIEWS", "split", { font: "condensed", size: 12, weight: 700, spacing: 1 }),
		digits: { kind: "text", style: T("display", 22) },
	},
	{
		name: "chunky",
		title: "Chunky",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#ff7eb3", accent2: "#ff4d8d", fg: "#ffffff", accent: "#ffffff" },
		h: 42,
		shape: "pill",
		fill: "vgrad",
		icon: "heart",
		digits: { kind: "text", style: T("rounded", 22, 900) },
		deco: ["shine"],
	},
	{
		name: "arrow",
		title: "Arrow",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#0ea5e9", fg: "#ffffff", label: "#e0f2fe" },
		shape: "arrow",
		label: lab("VIEWS", "left", { font: "condensed", size: 14, weight: 700, spacing: 1 }),
		digits: { kind: "text", style: T("condensed", 21, 700) },
	},
	{
		name: "chevron",
		title: "Chevron",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#facc15", fg: "#1c1917", accent: "#1c1917" },
		shape: "chevron",
		icon: "bolt",
		digits: { kind: "text", style: T("sans", 17, 800) },
	},
	{
		name: "hexagon",
		title: "Hexagon",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#14b8a6", fg: "#ffffff", label: "#ccfbf1" },
		h: 42,
		shape: "hex",
		label: lab("VIEWS", "top", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "text", style: T("geometric", 18, 700) },
	},
	{
		name: "banner",
		title: "Banner",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#b91c1c", fg: "#ffffff", label: "#fecaca" },
		shape: "banner",
		label: lab("views", "right", { size: 13, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 18, 700) },
	},
	{
		name: "hazard",
		title: "Hazard",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#f59e0b", fg: "#111111", accent2: "#111111", label: "#111111" },
		h: 40,
		shape: "rect",
		r: 0,
		label: lab("VIEWS", "left", { size: 15, weight: 400, spacing: 1 }),
		digits: { kind: "text", style: T("display", 24) },
		deco: ["stripes"],
	},
	{
		name: "jersey",
		title: "Jersey",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#1d4ed8", fg: "#ffffff", accent: "#facc15", label: "#bfdbfe" },
		h: 40,
		shape: "slant",
		label: lab("NO.", "left", { size: 12, weight: 700, italic: true }),
		digits: { kind: "text", style: T("condensed", 24, 800, { italic: true }) },
		deco: ["underline"],
	},
	{
		name: "billboard",
		title: "Billboard",
		category: "Bold",
		tone: "light",
		colors: { bg: "#fef08a", accent2: "#facc15", fg: "#1c1917", label: "#713f12" },
		h: 52,
		shape: "rect",
		fill: "vgrad",
		label: lab("PROFILE VIEWS", "top", { size: 9, spacing: 2 }),
		digits: { kind: "text", style: T("display", 30) },
	},
	{
		name: "ink",
		title: "Ink",
		category: "Bold",
		tone: "light",
		colors: {
			bg: "#ffffff",
			fg: "#111111",
			accent: "#111111",
			accent2: "#111111",
			label: "#444444",
		},
		shape: "rect",
		r: 0,
		stroke: "thin",
		label: lab("views", "left", { size: 14, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 19, 700) },
		deco: ["hardShadow"],
	},
	{
		name: "ribbon",
		title: "Ribbon",
		category: "Bold",
		tone: "dark",
		colors: { bg: "#312e81", fg: "#ffffff", accent: "#fbbf24" },
		shape: "banner",
		icon: "star",
		digits: { kind: "text", style: T("condensed", 19, 700) },
	},
	{
		name: "tab",
		title: "Tab",
		category: "Bold",
		tone: "solid",
		colors: { bg: "#10b981", fg: "#ffffff", accent: "#064e3b", label: "#d1fae5" },
		shape: "chevron",
		label: lab("VIEWS", "split", { font: "sans", size: 10, weight: 800 }),
		digits: { kind: "text", style: T("sans", 16, 800) },
	},

	// Retro
	{
		name: "dot-matrix",
		title: "Dot matrix",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#1a1205", fg: "#ffb000", label: "#b27a00", accent2: "#000000" },
		h: 40,
		shape: "round",
		r: 6,
		label: lab("VIEWS", "left", { size: 9, spacing: 2, weight: 600 }),
		digits: { kind: "matrix", pitch: 3.4 },
		deco: ["scanlines"],
	},
	{
		name: "pixel",
		title: "Pixel",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#2b1055", fg: "#ffe66d", label: "#c4a7ff" },
		h: 40,
		shape: "notch",
		label: lab("VIEWS", "top", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "pixel", pixel: 3.4 },
	},
	{
		name: "typewriter",
		title: "Typewriter",
		category: "Retro",
		tone: "light",
		colors: { bg: "#f4ecd8", fg: "#2a2420", accent: "#b8a98c", label: "#6b5d4f" },
		shape: "rect",
		stroke: "dashed",
		label: lab("views:", "left", { size: 14, weight: 400 }),
		digits: { kind: "text", style: T("typewriter", 18, 700) },
	},
	{
		name: "flip-clock",
		title: "Flip clock",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#1c1c1e", accent: "#2c2c2e", fg: "#f5f5f7", label: "#8e8e93" },
		h: 52,
		shape: "round",
		label: lab("VIEWS", "bottom", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "cells", cell: "flip", style: T("sans", 20, 700) },
	},
	{
		name: "keycaps",
		title: "Keycaps",
		category: "Retro",
		tone: "light",
		colors: { bg: "#e5e7eb", accent: "#ffffff", accent2: "#9ca3af", fg: "#111827" },
		h: 44,
		shape: "round",
		r: 10,
		digits: { kind: "cells", cell: "key", style: T("mono", 16, 700), places: 5 },
	},
	{
		name: "nixie",
		title: "Nixie",
		category: "Retro",
		tone: "dark",
		colors: {
			bg: "#120a06",
			accent: "#1f120b",
			accent2: "#5a3b25",
			fg: "#ff9a3c",
			label: "#a8673a",
		},
		h: 46,
		shape: "round",
		label: lab("VIEWS", "right", { size: 8, spacing: 2 }),
		digits: { kind: "cells", cell: "nixie", style: T("condensed", 22, 400) },
		deco: ["glow"],
	},
	{
		name: "arcade",
		title: "Arcade",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#000000", fg: "#39ff14", label: "#ff3cac", accent2: "#ffffff" },
		h: 40,
		shape: "rect",
		r: 0,
		label: lab("HI-SCORE", "left", { size: 10, weight: 700, spacing: 1 }),
		digits: { kind: "pixel", pixel: 3.2, places: 6 },
		deco: ["sparkles"],
	},
	{
		name: "vfd",
		title: "VFD",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#06201f", fg: "#4ff2e3" },
		h: 34,
		shape: "pill",
		digits: { kind: "matrix", pitch: 2.8, places: 6 },
		deco: ["glow"],
	},
	{
		name: "ticket",
		title: "Ticket",
		category: "Retro",
		tone: "light",
		colors: { bg: "#fff4e0", fg: "#7c2d12", accent: "#f97316", label: "#c2410c" },
		h: 42,
		shape: "ticket",
		stroke: "dashed",
		label: lab("ADMIT ONE", "top", { size: 8, weight: 700, spacing: 1.5 }),
		digits: { kind: "text", style: T("mono", 18, 700), format: "pad", places: 6 },
	},
	{
		name: "price-tag",
		title: "Price tag",
		category: "Retro",
		tone: "light",
		colors: { bg: "#fde68a", fg: "#422006", label: "#92400e" },
		shape: "tag",
		label: lab("No.", "sentence", { size: 14, weight: 400, italic: true }),
		digits: { kind: "text", style: T("slab", 17, 700) },
	},
	{
		name: "alarm",
		title: "Alarm clock",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#140303", fg: "#ff3b30", label: "#ff8a80" },
		h: 46,
		shape: "round",
		r: 10,
		label: lab("VIEWS", "top", { font: "sans", size: 7, weight: 700, spacing: 2 }),
		digits: { kind: "segment", size: 22 },
	},
	{
		name: "calculator",
		title: "Calculator",
		category: "Retro",
		tone: "light",
		colors: { bg: "#dfe7d0", fg: "#1d2a12", label: "#4b5a3a" },
		h: 38,
		shape: "rect",
		label: lab("views", "right", { font: "sans", size: 11, weight: 600 }),
		digits: { kind: "segment", size: 20, places: 7 },
		deco: ["bevel"],
	},
	{
		name: "synthwave",
		title: "Synthwave",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#2b0b3f", accent2: "#ff3c78", fg: "#ffe66d", label: "#ffb3d1" },
		h: 42,
		shape: "round",
		fill: "lgrad",
		label: lab("VIEWS", "left", { size: 13, weight: 400, spacing: 1.5 }),
		digits: { kind: "text", style: T("display", 24, 400, { italic: true }) },
		deco: ["grid"],
	},
	{
		name: "drum",
		title: "Drum counter",
		category: "Retro",
		tone: "dark",
		colors: { bg: "#27272a", accent: "#09090b", fg: "#fafafa", label: "#a1a1aa" },
		h: 52,
		shape: "round",
		label: lab("VIEWS", "top", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "cells", cell: "odo", style: T("mono", 18, 700), places: 7 },
	},

	// Digital
	{
		name: "cli",
		title: "CLI",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#0d1117", fg: "#e6edf3", label: "#7ee787" },
		h: 32,
		shape: "round",
		r: 6,
		label: lab("$ views", "sentence", { size: 13, weight: 400 }),
		digits: { kind: "text", style: T("mono", 14, 700), format: "plain" },
	},
	{
		name: "comment",
		title: "Code comment",
		category: "Digital",
		tone: "light",
		colors: { bg: "#f6f8fa", fg: "#24292f", accent: "#d0d7de", label: "#6a737d" },
		h: 28,
		shape: "rect",
		label: lab("// profile views:", "sentence", { size: 13, weight: 400, italic: true }),
		digits: { kind: "text", style: T("mono", 13, 700) },
		deco: ["edge"],
	},
	{
		name: "hex-count",
		title: "Hex count",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#0b1220", fg: "#93c5fd", accent2: "#1e3a5f", label: "#64748b" },
		shape: "round",
		r: 4,
		label: lab("views", "left", { size: 11, weight: 400 }),
		digits: { kind: "text", style: T("mono", 16, 700), format: "hex" },
		deco: ["grid"],
	},
	{
		name: "stats",
		title: "Stats",
		category: "Digital",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#0f172a", accent: "#2563eb", label: "#64748b" },
		h: 46,
		shape: "round",
		stroke: "thin",
		icon: "bars",
		iconStyle: "disc",
		label: lab("PROFILE VIEWS", "top", { size: 8, weight: 700, spacing: 1 }),
		digits: { kind: "text", style: T("sans", 18, 800) },
	},
	{
		name: "live",
		title: "Live",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#111111", fg: "#ffffff", accent: "#ef4444", label: "#ef4444" },
		h: 30,
		shape: "pill",
		icon: "pulse",
		label: lab("LIVE", "right", { size: 10, weight: 700, spacing: 1.5 }),
		digits: { kind: "text", style: T("mono", 14, 700) },
	},
	{
		name: "blueprint",
		title: "Blueprint",
		category: "Digital",
		tone: "dark",
		colors: {
			bg: "#1e3a8a",
			fg: "#ffffff",
			accent: "#93c5fd",
			accent2: "#93c5fd",
			label: "#bfdbfe",
		},
		h: 44,
		shape: "rect",
		stroke: "thin",
		label: lab("PROFILE VIEWS", "top", { size: 8, weight: 400, spacing: 1.5 }),
		digits: { kind: "text", style: T("condensed", 19, 500) },
		deco: ["grid"],
	},
	{
		name: "hud",
		title: "HUD",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#020617", fg: "#22d3ee", accent: "#22d3ee", label: "#0e7490" },
		h: 46,
		shape: "rect",
		r: 0,
		label: lab("VIEWS", "bottom", { size: 8, weight: 700, spacing: 3 }),
		digits: { kind: "text", style: T("condensed", 22, 700) },
		deco: ["corners"],
	},
	{
		name: "cyber",
		title: "Cyber",
		category: "Digital",
		tone: "dark",
		colors: {
			bg: "#0a0014",
			fg: "#ff4fd8",
			accent: "#ff00aa",
			accent2: "#ff00aa",
			label: "#0a0014",
		},
		h: 38,
		shape: "notch",
		label: lab("VIEWS", "split", { size: 12, weight: 800, spacing: 1.5 }),
		digits: { kind: "text", style: T("condensed", 21, 700) },
		deco: ["glow", "grid"],
	},
	{
		name: "globe",
		title: "Globe",
		category: "Digital",
		tone: "light",
		colors: { bg: "#ecfeff", fg: "#164e63", accent: "#0891b2", label: "#0e7490" },
		h: 34,
		shape: "round",
		icon: "globe",
		label: lab("visitors", "right", { size: 12, weight: 500 }),
		digits: { kind: "text", style: T("geometric", 16, 700) },
	},
	{
		name: "prompt",
		title: "Prompt",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#1e293b", fg: "#f1f5f9", accent: "#38bdf8", label: "#94a3b8" },
		h: 32,
		shape: "round",
		icon: "hash",
		label: lab("views", "left", { size: 12, weight: 400 }),
		digits: { kind: "text", style: T("mono", 14, 700) },
	},
	{
		name: "terminal-glow",
		title: "CRT",
		category: "Digital",
		tone: "dark",
		colors: { bg: "#031a09", fg: "#33ff66", label: "#1f9e40", accent2: "#000000" },
		h: 40,
		shape: "round",
		r: 10,
		label: lab(">", "sentence", { font: "mono", size: 16, weight: 700 }, "_"),
		digits: { kind: "matrix", pitch: 2.8 },
		deco: ["scanlines", "glow"],
	},
	{
		name: "otp",
		title: "Code input",
		category: "Digital",
		tone: "light",
		colors: { bg: "#f8fafc", fg: "#0f172a", accent: "#94a3b8" },
		h: 42,
		shape: "round",
		digits: { kind: "cells", cell: "slot", style: T("sans", 18, 700) },
	},
	{
		name: "boxes",
		title: "Boxes",
		category: "Digital",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#111111", accent: "#d4d4d8", label: "#a1a1aa" },
		h: 42,
		shape: "round",
		label: lab("VIEWS", "left", { size: 8, spacing: 2 }),
		digits: { kind: "cells", cell: "box", style: T("mono", 16, 600) },
	},

	// Playful
	{
		name: "bubble",
		title: "Speech bubble",
		category: "Playful",
		tone: "solid",
		colors: { bg: "#6366f1", fg: "#ffffff", label: "#e0e7ff" },
		h: 42,
		shape: "bubble",
		r: 10,
		label: lab("", "sentence", { size: 13, weight: 700 }, "views!"),
		digits: { kind: "text", style: T("rounded", 16, 800) },
	},
	{
		name: "confetti",
		title: "Confetti",
		category: "Playful",
		tone: "light",
		colors: {
			bg: "#fff1f2",
			fg: "#9f1239",
			accent: "#f43f5e",
			accent2: "#f59e0b",
			label: "#e11d48",
		},
		h: 40,
		shape: "pill",
		icon: "sparkle",
		label: lab("views", "right", { size: 12, weight: 700 }),
		digits: { kind: "text", style: T("rounded", 18, 800) },
		deco: ["confetti"],
	},
	{
		name: "sparkle",
		title: "Sparkle",
		category: "Playful",
		tone: "dark",
		colors: { bg: "#1e1b4b", accent: "#f0abfc", accent2: "#818cf8", label: "#c7d2fe" },
		h: 42,
		shape: "round",
		r: 10,
		label: lab("views", "right", { size: 12, weight: 600 }),
		digits: { kind: "text", style: T("sans", 20, 800) },
		deco: ["sparkles", "gradText"],
	},
	{
		name: "lovely",
		title: "Lovely",
		category: "Playful",
		tone: "light",
		colors: { bg: "#ffe4e6", fg: "#881337", accent: "#e11d48", label: "#be123c" },
		h: 34,
		shape: "pill",
		icon: "heart",
		iconStyle: "disc",
		label: lab("views", "right", { size: 13, weight: 400 }),
		digits: { kind: "text", style: T("hand", 17, 700) },
	},
	{
		name: "fire",
		title: "Fire",
		category: "Playful",
		tone: "solid",
		colors: {
			bg: "#f97316",
			accent2: "#dc2626",
			fg: "#ffffff",
			accent: "#fef08a",
			label: "#ffedd5",
		},
		h: 38,
		shape: "round",
		fill: "lgrad",
		icon: "flame",
		label: lab("views", "right", { font: "sans", size: 12, weight: 700 }),
		digits: { kind: "text", style: T("display", 21) },
	},
	{
		name: "doodle",
		title: "Doodle",
		category: "Playful",
		tone: "light",
		colors: { bg: "#fffbea", fg: "#1f2937", accent: "#1f2937", label: "#6b7280" },
		h: 48,
		shape: "round",
		r: 12,
		stroke: "dashed",
		label: lab("profile views", "top", { size: 11, weight: 400 }),
		digits: { kind: "text", style: T("hand", 20, 700) },
	},
	{
		name: "candy",
		title: "Candy",
		category: "Playful",
		tone: "light",
		colors: { bg: "#fce7f3", accent2: "#f472b6", fg: "#831843", accent: "#db2777" },
		h: 38,
		shape: "pill",
		icon: "star",
		digits: { kind: "text", style: T("rounded", 18, 800) },
		deco: ["stripes"],
	},
	{
		name: "polka",
		title: "Polka",
		category: "Playful",
		tone: "light",
		colors: {
			bg: "#fef3c7",
			accent2: "#d97706",
			accent: "#d97706",
			fg: "#78350f",
			label: "#ffffff",
		},
		h: 38,
		shape: "round",
		r: 10,
		label: lab("views", "split", { size: 12, weight: 800 }),
		digits: { kind: "text", style: T("rounded", 17, 800) },
		deco: ["dots"],
	},
	{
		name: "zap",
		title: "Zap",
		category: "Playful",
		tone: "solid",
		colors: { bg: "#fde047", fg: "#1c1917", accent: "#1c1917", label: "#44403c" },
		shape: "slant",
		icon: "bolt",
		iconStyle: "disc",
		label: lab("VIEWS", "left", { size: 11, weight: 700 }),
		digits: { kind: "text", style: T("condensed", 21, 800, { italic: true }) },
	},
	{
		name: "wave",
		title: "Wave",
		category: "Playful",
		tone: "light",
		colors: { bg: "#e0f2fe", fg: "#075985", accent2: "#38bdf8", label: "#0284c7" },
		h: 44,
		shape: "round",
		r: 10,
		label: lab("PROFILE VIEWS", "top", { size: 8, weight: 700, spacing: 1.2 }),
		digits: { kind: "text", style: T("rounded", 19, 800) },
		deco: ["wave"],
	},
	{
		name: "crown",
		title: "Crown",
		category: "Playful",
		tone: "dark",
		colors: { bg: "#1c1917", fg: "#fde68a", accent: "#f59e0b", label: "#d6d3d1" },
		h: 38,
		shape: "round",
		r: 10,
		icon: "crown",
		iconStyle: "disc",
		label: lab("views", "right", { size: 12, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 18, 700) },
	},
	{
		name: "trophy",
		title: "Trophy",
		category: "Playful",
		tone: "light",
		colors: { bg: "#fef9c3", fg: "#713f12", accent: "#ca8a04", label: "#a16207" },
		h: 42,
		shape: "notch",
		icon: "trophy",
		label: lab("VIEWS", "top", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "text", style: T("slab", 18, 700) },
	},
	{
		name: "rocket",
		title: "Rocket",
		category: "Playful",
		tone: "light",
		colors: { bg: "#ede9fe", fg: "#4c1d95", accent: "#7c3aed" },
		h: 34,
		shape: "arrow",
		icon: "rocket",
		iconStyle: "disc",
		digits: { kind: "text", style: T("rounded", 16, 800) },
	},
	{
		name: "tiles",
		title: "Tiles",
		category: "Playful",
		tone: "light",
		colors: {
			bg: "#f0fdf4",
			accent: "#22c55e",
			accent2: "#15803d",
			fg: "#ffffff",
			label: "#15803d",
		},
		h: 44,
		shape: "round",
		r: 10,
		label: lab("views", "right", { size: 12, weight: 700 }),
		digits: { kind: "cells", cell: "tile", style: T("rounded", 17, 800), places: 5 },
	},
	{
		name: "gumballs",
		title: "Gumballs",
		category: "Playful",
		tone: "light",
		colors: { bg: "#fff7ed", accent: "#fb923c", fg: "#ffffff", label: "#c2410c" },
		h: 38,
		shape: "pill",
		label: lab("VIEWS", "left", { size: 9, weight: 800, spacing: 1 }),
		digits: { kind: "cells", cell: "circle", style: T("sans", 13, 800) },
	},
	{
		name: "pixel-heart",
		title: "Pixel heart",
		category: "Playful",
		tone: "light",
		colors: { bg: "#fdf2f8", fg: "#be185d", accent: "#ec4899" },
		h: 34,
		shape: "pill",
		icon: "heart",
		digits: { kind: "pixel", pixel: 3 },
	},
	{
		name: "notebook",
		title: "Notebook",
		category: "Playful",
		tone: "light",
		colors: { bg: "#ffffff", accent2: "#93c5fd", fg: "#1e3a8a", label: "#3b82f6" },
		shape: "rect",
		label: lab("views", "left", { size: 13, weight: 400 }),
		digits: { kind: "text", style: T("hand", 18, 700) },
		deco: ["grid"],
	},
	{
		name: "mint-leaf",
		title: "Mint leaf",
		category: "Playful",
		tone: "light",
		colors: { bg: "#ccfbf1", fg: "#134e4a", accent: "#14b8a6" },
		h: 34,
		shape: "leaf",
		icon: "sparkle",
		iconStyle: "disc",
		digits: { kind: "text", style: T("rounded", 16, 800) },
	},

	// Elegant
	{
		name: "serif-card",
		title: "Serif card",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#fffdf7", fg: "#1f2937", accent: "#b59f6b", label: "#8b7a52" },
		h: 52,
		shape: "round",
		r: 6,
		stroke: "double",
		label: lab("PROFILE VIEWS", "top", { size: 8, weight: 400, spacing: 2.5 }),
		digits: { kind: "text", style: T("serif", 22, 400) },
	},
	{
		name: "gilded",
		title: "Gilded",
		category: "Elegant",
		tone: "dark",
		colors: { bg: "#111111", fg: "#e7c873", accent: "#b8963e", label: "#a89060" },
		h: 48,
		shape: "rect",
		stroke: "double",
		label: lab("views", "bottom", { size: 10, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 20, 400, { italic: true }) },
	},
	{
		name: "leaf",
		title: "Leaf",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#ecfdf5", fg: "#064e3b", label: "#059669" },
		shape: "leaf",
		label: lab("visits", "top", { size: 12, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 17, 600) },
	},
	{
		name: "editorial",
		title: "Editorial",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#111111", accent: "#d4351c", label: "#555555" },
		h: 54,
		shape: "rect",
		r: 0,
		label: lab("Views", "top", { size: 14, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 24, 700) },
		deco: ["edge"],
	},
	{
		name: "glass",
		title: "Glass",
		category: "Elegant",
		tone: "dark",
		colors: {
			bg: "#334155",
			accent2: "#0f172a",
			fg: "#f8fafc",
			accent: "#94a3b8",
			label: "#cbd5e1",
		},
		h: 40,
		shape: "round",
		r: 12,
		fill: "vgrad",
		stroke: "thin",
		label: lab("Views", "left", { size: 12, weight: 500 }),
		digits: { kind: "text", style: T("geometric", 18, 300) },
		deco: ["shine"],
	},
	{
		name: "soft",
		title: "Soft shadow",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#18181b", accent: "#18181b", label: "#71717a" },
		h: 40,
		shape: "pill",
		icon: "user",
		iconStyle: "disc",
		label: lab("visitors", "right", { size: 11, weight: 500 }),
		digits: { kind: "text", style: T("geometric", 17, 700) },
		deco: ["softShadow"],
	},
	{
		name: "neumorph",
		title: "Raised",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#e0e7ff", fg: "#3730a3", label: "#6366f1" },
		h: 40,
		shape: "round",
		r: 14,
		label: lab("VIEWS", "left", { size: 8, weight: 800, spacing: 2 }),
		digits: { kind: "text", style: T("rounded", 20, 800) },
		deco: ["softShadow"],
	},
	{
		name: "noir",
		title: "Noir",
		category: "Elegant",
		tone: "dark",
		colors: { bg: "#0c0a09", fg: "#fafaf9", accent: "#a8a29e", label: "#a8a29e" },
		h: 40,
		shape: "rect",
		r: 0,
		label: lab("seen", "sentence", { size: 13, weight: 400, italic: true }, "times"),
		digits: { kind: "text", style: T("serif", 20, 700, { italic: true }) },
		deco: ["underline"],
	},
	{
		name: "capsule",
		title: "Capsule",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#7c2d12", accent: "#ea580c", label: "#9a3412" },
		h: 34,
		shape: "pill",
		stroke: "thick",
		icon: "star",
		label: lab("views", "right", { size: 13, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 16, 700) },
	},
	{
		name: "duotone",
		title: "Duotone",
		category: "Elegant",
		tone: "light",
		colors: { bg: "#ffffff", fg: "#111111", accent: "#111111", label: "#ffffff" },
		h: 34,
		shape: "round",
		stroke: "thin",
		icon: "eye",
		label: lab("VIEWS", "split", { size: 10, weight: 700, spacing: 1.5 }),
		digits: { kind: "text", style: T("mono", 15, 700) },
	},

	// Dark
	{
		name: "midnight",
		title: "Midnight",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#0f0e2c", fg: "#a5b4fc", accent: "#3b3a9e", label: "#6366f1" },
		shape: "pill",
		stroke: "thin",
		label: lab("VIEWS", "left", { size: 9, weight: 700, spacing: 2 }),
		digits: { kind: "text", style: T("sans", 17, 700) },
		deco: ["glow"],
	},
	{
		name: "aurora",
		title: "Aurora",
		category: "Dark",
		tone: "dark",
		colors: {
			bg: "#0f766e",
			accent2: "#7c3aed",
			fg: "#ffffff",
			accent: "#a7f3d0",
			label: "#ccfbf1",
		},
		h: 42,
		shape: "round",
		r: 12,
		fill: "lgrad",
		icon: "sparkle",
		label: lab("views", "left", { size: 12, weight: 500 }),
		digits: { kind: "text", style: T("sans", 19, 800) },
	},
	{
		name: "starfield",
		title: "Starfield",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#0b1026", fg: "#fef3c7", accent2: "#fef3c7", label: "#94a3b8" },
		h: 42,
		shape: "round",
		label: lab("views", "right", { size: 12, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 19, 400) },
		deco: ["sparkles"],
	},
	{
		name: "obsidian",
		title: "Obsidian",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#18181b", fg: "#e4e4e7", accent: "#a1a1aa", label: "#71717a" },
		h: 38,
		shape: "hex",
		stroke: "thin",
		icon: "eye",
		iconStyle: "ring",
		label: lab("views", "right", { size: 10, weight: 400 }),
		digits: { kind: "text", style: T("mono", 17, 700) },
	},
	{
		name: "ember-glow",
		title: "Ember glow",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#1c0a02", fg: "#ffb26b", accent: "#ff7a1a", label: "#c2410c" },
		h: 40,
		shape: "leaf",
		icon: "flame",
		iconStyle: "ring",
		label: lab("VIEWS", "top", { size: 8, weight: 700, spacing: 2 }),
		digits: { kind: "text", style: T("geometric", 18, 700) },
		deco: ["glow"],
	},
	{
		name: "led-strip",
		title: "LED strip",
		category: "Dark",
		tone: "dark",
		colors: { bg: "#050505", fg: "#ff2d55", label: "#8e1a30" },
		h: 30,
		shape: "rect",
		r: 2,
		label: lab("VIEWS", "right", { size: 8, spacing: 2 }),
		digits: { kind: "matrix", pitch: 2.4, places: 7 },
		deco: ["glow"],
	},
	{
		name: "velvet",
		title: "Velvet",
		category: "Dark",
		tone: "dark",
		colors: {
			bg: "#3b0764",
			accent2: "#1e0333",
			fg: "#f5d0fe",
			accent: "#e879f9",
			label: "#d8b4fe",
		},
		h: 36,
		shape: "ticket",
		fill: "vgrad",
		icon: "heart",
		label: lab("views", "right", { size: 12, weight: 400, italic: true }),
		digits: { kind: "text", style: T("serif", 18, 700) },
	},
	{
		name: "carbon",
		title: "Carbon",
		category: "Dark",
		tone: "dark",
		colors: {
			bg: "#1f1f1f",
			accent2: "#000000",
			fg: "#f97316",
			accent: "#f97316",
			label: "#a3a3a3",
		},
		h: 38,
		shape: "slant",
		label: lab("VIEWS", "left", { size: 10, weight: 700, spacing: 2 }),
		digits: { kind: "text", style: T("slab", 19, 700) },
		deco: ["dots", "underline"],
	},
	{
		name: "orbit",
		title: "Orbit",
		category: "Dark",
		tone: "dark",
		colors: {
			bg: "#0c1222",
			fg: "#e0f2fe",
			accent: "#38bdf8",
			accent2: "#38bdf8",
			label: "#7dd3fc",
		},
		h: 40,
		shape: "pill",
		icon: "globe",
		iconStyle: "ring",
		label: lab("visitors", "bottom", { size: 9, weight: 400 }),
		digits: { kind: "text", style: T("geometric", 17, 700) },
		deco: ["dots"],
	},
];

/** What a design is made of, for checking that no two designs are near copies. */
export function signature(design: Design): string[] {
	const d = design.digits;
	return [
		design.shape,
		d.kind === "cells" ? `cells:${d.cell}` : d.kind,
		d.kind === "text" || d.kind === "cells" ? d.style.font : "glyphs",
		design.label?.pos ?? "nolabel",
		design.icon ? `${design.icon}:${design.iconStyle ?? "plain"}` : "noicon",
		[...(design.deco ?? []), design.fill ?? "solid", design.stroke ?? "nostroke"].sort().join("+"),
	];
}
