const PLACES = 7;

const svgHeaders = {
	"Content-Type": "image/svg+xml",
	"Cache-Control": "max-age=0, no-cache, no-store, must-revalidate",
	Pragma: "no-cache",
	Expires: "0",
};

export function svgResponse(svg: string | null, status = 200): Response {
	return new Response(svg, { status, headers: svgHeaders });
}

export function errorSvg(message: string): string {
	const width = message.length * 8 + 10;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20"><text y="15" font-family="monospace" font-size="13" fill="red">${escapeXml(message)}</text></svg>`;
}

export function terminalSvg(count: number, bg = "#000000", fg = "#00FF13"): string {
	const digits = count.toString().padStart(PLACES, "0").split("");
	const cells = digits
		.map(
			(digit, index) => `
		<rect fill="${bg}" x="${index * 32}" width="29" height="29"></rect>
		<text font-family="Courier" font-size="24" font-weight="normal" fill="${fg}">
			<tspan x="${index * 32 + 7}" y="22">${digit}</tspan>
		</text>`,
		)
		.join("");

	return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${digits.length * 32}px" height="30px" version="1.1" xmlns="http://www.w3.org/2000/svg">
	<title>Count</title>
	<g font-family="monospace" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">${cells}
	</g>
</svg>`;
}

function escapeXml(value: string): string {
	return value.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
