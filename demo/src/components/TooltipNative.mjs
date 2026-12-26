const buttons = [["Profile", "Name, email and photo"], ["Team", "Who has access to the project"], ["Billing", "Invoices and payment methods"]];
const markup = (attribute) =>
	buttons
		.map(([text, tooltip]) => `<button type="button" class="btn" data-component="TooltipNative" data-tooltip="${tooltip}"${attribute} data-position="{{position}}">${text}</button>`)
		.join("\n");

export default {
	name: "TooltipNative",
	description: "A tooltip without a library, placed by CSS anchor positioning. In a group, one tooltip glides from element to element.",
	keywords: "hint info label on hover popover anchor",
	notes: [
		"Browsers without the Popover API or CSS anchor positioning get the same from a few lines of JavaScript.",
	],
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
