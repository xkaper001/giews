/**
 * Badge colours. Every template draws with up to five colour slots, each with a
 * default, and any of them can be changed from the badge URL:
 *
 *   /xkaper001/neon?fg=ff5c5c&bg=000
 *
 * Only hex colours (3, 6 or 8 digits, the # is optional) and a few colour
 * names are accepted. Anything else is ignored, so nothing from the URL can end
 * up in the SVG except a colour this file built itself.
 */

export const SLOTS = ["bg", "fg", "accent", "accent2", "label"] as const;
export type Slot = (typeof SLOTS)[number];
export type Colors = Record<Slot, string>;

export const SLOT_TITLES: Record<Slot, string> = {
	bg: "Background",
	fg: "Number",
	accent: "Accent",
	accent2: "Second accent",
	label: "Label",
};

/** Colours a template that doesn't use a slot falls back to. */
export const BASE: Colors = {
	bg: "#ffffff",
	fg: "#1c1714",
	accent: "#f0662e",
	accent2: "#8b4f68",
	label: "#6f655d",
};

const NAMED = new Map<string, string>(
	Object.entries({
		white: "#ffffff",
		black: "#000000",
		red: "#e5484d",
		orange: "#f0662e",
		yellow: "#f5c542",
		green: "#30a46c",
		teal: "#12a594",
		blue: "#1f6fd1",
		indigo: "#3e63dd",
		purple: "#8e4ec6",
		pink: "#d6409f",
		gray: "#8b8d98",
		grey: "#8b8d98",
		transparent: "#00000000",
	}),
);

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** A safe colour for the SVG, or null for anything that isn't one. */
export function parseColor(value: string | null | undefined): string | null {
	if (!value) return null;
	const named = NAMED.get(value.toLowerCase());
	if (named) return named;
	const match = HEX.exec(value);
	return match ? `#${match[1]!.toLowerCase()}` : null;
}

/** #rgb, #rrggbb or #rrggbbaa as #rrggbb, for colour pickers. */
export function toHex6(color: string): string {
	const hex = color.replace("#", "").toLowerCase();
	if (hex.length === 3)
		return `#${Array.from(hex)
			.map((c) => c + c)
			.join("")}`;
	return `#${hex.slice(0, 6)}`;
}

/** The colours set in a URL's query, for example ?bg=000&fg=ff5c5c. */
export function colorsFromParams(params: URLSearchParams | null): Partial<Colors> {
	const colors: Partial<Colors> = {};
	if (!params) return colors;
	for (const slot of SLOTS) {
		const color = parseColor(params.get(slot));
		if (color) colors[slot] = color;
	}
	return colors;
}

/**
 * Colour presets. A theme sets every slot of a template at once, with
 * ?theme=grape, and the older `<layout>-<theme>` badge names use them too.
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

export const THEME_BY_NAME = new Map(THEMES.map((theme) => [theme.name, theme]));

/**
 * How a theme's four colours land on a template's slots. A light template has
 * a soft background, a dark one a deep background, and a solid one is filled
 * with the theme's main colour.
 */
export type Tone = "light" | "dark" | "solid";

export function themeColors(theme: Theme, tone: Tone): Colors {
	switch (tone) {
		case "light":
			return {
				bg: theme.soft,
				fg: theme.deep,
				accent: theme.accent,
				accent2: theme.glow,
				label: theme.accent,
			};
		case "dark":
			return {
				bg: theme.deep,
				fg: theme.glow,
				accent: theme.glow,
				accent2: theme.accent,
				label: theme.soft,
			};
		case "solid":
			return {
				bg: theme.accent,
				fg: "#ffffff",
				accent: theme.soft,
				accent2: theme.deep,
				label: theme.soft,
			};
	}
}
