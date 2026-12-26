export default {
	name: "Tooltip",
	description: "A tooltip that stays inside the window: Floating UI moves it to the other side where there is no room.",
	keywords: "hint info label on hover floating",
	layout: "center",
	height: 340,
	hint: "Hover the button or reach it with the Tab key.",
	library: "Floating UI",
	assets: [
		{ type: "script", id: "floating-ui-js", url: "https://cdn.jsdelivr.net/npm/@floating-ui/core@1.6.0" },
		{ type: "script", id: "floating-ui-dom-js", url: "https://cdn.jsdelivr.net/npm/@floating-ui/dom@1.6.3" },
	],
	options: {},
	attributes: {
		position: { default: "top", choices: ["top", "right", "bottom", "left"], description: "The side it prefers." },
		tooltip: { default: "Saves the report as a PDF", description: "What it says." },
	},
	styles: {
		"--tooltip-duration": { default: 0.2, min: 0, max: 1, step: 0.05, unit: "s", description: "Time it takes to appear." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<button type="button" class="btn" data-component="Tooltip" data-tooltip="{{tooltip}}" data-position="{{position}}">
	Export
</button>`,
};
