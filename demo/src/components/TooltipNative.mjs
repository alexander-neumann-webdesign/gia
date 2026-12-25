const buttons = [["Profile", "Name, address and photo"], ["Tickets", "Everything you have booked"], ["Alerts", "Tells you when a crossing is cancelled"]];
const markup = (attribute) =>
	buttons
		.map(([text, tooltip]) => `<button type="button" class="btn" data-component="TooltipNative" data-tooltip="${tooltip}"${attribute} data-position="{{position}}">${text}</button>`)
		.join("\n");

export default {
	name: "TooltipNative",
	description: "A tooltip without a library, placed by CSS anchor positioning. In a group, one tooltip glides from element to element.",
	icon: `<rect class="soft" x="12" y="42" width="20" height="12" rx="3"/><rect x="12" y="42" width="20" height="12" rx="3"/><rect x="38" y="42" width="20" height="12" rx="3"/><rect x="64" y="42" width="20" height="12" rx="3"/><path class="af" d="M34 10h28a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-9l-5 6-5-6h-9a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"/><path class="a" d="M26 19H12m4-4-4 4 4 4M70 19h14m-4-4 4 4-4 4"/>`,
	layout: "row",
	height: 340,
	hint: "Move from one button to the next, with the mouse or the Tab key.",
	options: {},
	attributes: {
		position: { default: "top", choices: ["top", "right", "bottom", "left"], description: "The side it prefers." },
	},
	styles: {
		"--tooltip-duration": { default: 0.4, min: 0, max: 1.5, step: 0.05, unit: "s", description: "Time it takes to reach the next element of the group." },
	},
	presets: [
		{ name: "One for the group", options: {} },
		{ name: "One for each", options: {}, html: markup("") },
	],
	html: `<!-- Elements with the same data-tooltip-group share one tooltip -->\n${markup(` data-tooltip-group="account"`)}`,
};
