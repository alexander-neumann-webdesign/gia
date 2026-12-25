export default {
	name: "Tooltip",
	description: "A tooltip that stays inside the window: Floating UI moves it to the other side where there is no room.",
	icon: `<rect class="soft" x="32" y="40" width="32" height="14" rx="3"/><rect x="32" y="40" width="32" height="14" rx="3"/><path class="af" d="M22 10h52a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H53l-5 6-5-6H22a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"/><path class="i" d="M28 19h40"/>`,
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
		tooltip: { default: "Opens the timetable as a PDF", description: "What it says." },
	},
	styles: {
		"--tooltip-duration": { default: 0.2, min: 0, max: 1, step: 0.05, unit: "s", description: "Time it takes to appear." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<button type="button" class="btn" data-component="Tooltip" data-tooltip="{{tooltip}}" data-position="{{position}}">
	Print
</button>`,
};
