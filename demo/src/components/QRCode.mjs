export default {
	name: "QRCode",
	description: "Draws a QR code as an SVG in the browser, so nothing has to be generated on the server.",
	icon: `<path d="M28 12h12v12H28zM56 12h12v12H56zM28 40h12v12H28z"/><path class="f" d="M32 16h4v4h-4zM60 16h4v4h-4zM32 44h4v4h-4z" stroke="none"/><path class="af" d="M46 12h4v8h-4zM46 26h8v4h-8zM28 30h8v4h-8zM56 30h12v4H56zM46 38h4v8h-4zM54 40h6v4h-6zM64 40h4v12h-4zM54 48h6v4h-6z"/>`,
	layout: "center",
	height: 340,
	library: "qrcode-generator",
	assets: [{ type: "script", id: "qrcode-generator-js", url: "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js" }],
	options: {
		contents: { default: "https://example.com", description: "The text or the link in the code." },
		typeNumber: { default: 4, min: 0, max: 20, step: 1, description: "Size of the grid. 0 takes the smallest one the text fits into, a number that is too small is an error." },
		errorCorrectionLevel: { default: "L", choices: ["L", "M", "Q", "H"], description: "How much of the code may be damaged: 7, 15, 25 or 30 %." },
	},
	styles: {
		"--qr-size": { default: 220, min: 80, max: 400, step: 10, unit: "px", description: "Width with its border." },
	},
	presets: [
		{ name: "Link", options: { contents: "https://github.com/alexander-neumann-webdesign/gia", typeNumber: 0 } },
		{ name: "Wi-Fi", options: { contents: "WIFI:T:WPA;S:Skerry Line;P:out-to-sea;;", typeNumber: 0, errorCorrectionLevel: "Q" } },
	],
	html: `<div data-component="QRCode" {{options}} role="img" aria-label="QR code"></div>`,
};
