export default {
	name: "MultipleSelect",
	description: "Turns a select with several choices into a list of checkboxes, with a search field if there are many.",
	icon: `<rect x="20" y="8" width="56" height="14" rx="3"/><path d="M26 15h22M66 13l3 4 3-4"/><path class="soft" d="M20 26h56v32H20z"/><path d="M20 26h56v32H20zM40 33h26M40 42h20M40 51h24"/><path class="af" d="M26 30h7v7h-7zM26 48h7v7h-7z"/><path d="M26 39h7v7h-7z"/>`,
	layout: "top",
	height: 420,
	library: "multiple-select-vanilla",
	assets: [
		{ type: "style", id: "multiple-select-css", url: "https://unpkg.com/multiple-select-vanilla@4.4.1/dist/styles/css/multiple-select.css" },
		// Version 5 no longer sets the window.multipleSelect global that this component uses
		{ type: "script", id: "multiple-select-js", url: "https://unpkg.com/multiple-select-vanilla@4.4.1/dist/browser/multiple-select.js", module: true },
	],
	options: {
		placeholder: { default: "", description: "What it says while nothing is chosen." },
		filter: { default: false, description: "Adds a search field." },
	},
	more: "Also every other option of multiple-select-vanilla, e.g. single, selectAll or maxHeight.",
	styles: {
		"--select-height": { default: 46, min: 28, max: 72, step: 2, unit: "px", description: "Height of the closed field." },
	},
	presets: [
		{ name: "With search", options: { placeholder: "Choose some fruits", filter: true } },
		{ name: "Plain", options: { placeholder: "Choose some fruits" } },
	],
	html: `<label for="fruits">Provisions</label>
<select id="fruits" name="fruits[]" multiple data-component="MultipleSelect" {{options}}>
	<option value="apple" selected>Apples</option>
	<option value="banana">Bananas</option>
	<option value="cherry">Cherries</option>
	<option value="mango">Mangos</option>
	<option value="orange">Oranges</option>
</select>`,
	css: `select, .ms-parent { width: 100% !important; }
label { display: block; margin-bottom: 0.35rem; font-weight: 600; }
.ms-drop label { margin: 0; font-weight: 400; }
.ms-search input { width: 100%; }`,
};
