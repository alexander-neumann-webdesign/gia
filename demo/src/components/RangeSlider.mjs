export default {
	name: "RangeSlider",
	description: "A slider with one or two handles that stays in step with number inputs, so forms and filters can use it like any other field.",
	icon: `<path d="M14 26h68" stroke-width="4"/><path class="a" d="M32 26h32" stroke-width="4"/><circle class="af" cx="32" cy="26" r="7"/><circle class="af" cx="64" cy="26" r="7"/><rect class="soft" x="14" y="42" width="30" height="12" rx="2"/><rect x="14" y="42" width="30" height="12" rx="2"/><rect x="52" y="42" width="30" height="12" rx="2"/>`,
	layout: "wide",
	height: 320,
	library: "noUiSlider",
	assets: [
		{ type: "style", id: "nouislider-css", url: "https://unpkg.com/nouislider@15.8.1/dist/nouislider.min.css" },
		{ type: "script", id: "nouislider-js", url: "https://unpkg.com/nouislider@15.8.1/dist/nouislider.min.js" },
	],
	options: {
		start: { default: [0, 100], type: "json", rows: 1, description: "Where the handles are at the beginning. One number for each." },
		range: { default: { min: 0, max: 100 }, type: "json", rows: 1, description: "From where to where it goes." },
		step: { default: 1, min: 0.1, max: 25, step: 0.1, description: "The numbers in between. Also decides about the decimal places." },
		connect: { default: true, choices: [true, false, "lower", "upper"], description: "What is filled: between two handles, or on one side of a single one." },
		tooltips: { default: true, description: "Shows the number above every handle." },
	},
	more: "Also every other option of noUiSlider that can be written as JSON, e.g. margin, limit or pips.",
	styles: {
		"--range-track": { default: 6, min: 1, max: 40, step: 1, unit: "px", description: "Height of the track." },
		"--range-handle": { default: 24, min: 12, max: 60, step: 2, unit: "px", description: "Size of the handles." },
	},
	presets: [
		{ name: "Range", options: { start: [20, 80] } },
		{
			name: "Single value",
			options: { start: [5], connect: "lower", range: { min: 1, max: 10 } },
			html: `<div data-component="RangeSlider" {{options}}>
	<div data-ref="slider"></div>
	<input type="hidden" data-ref="inputs" name="satisfaction">
</div>`,
		},
	],
	html: `<div data-component="RangeSlider" {{options}}>
	<div data-ref="slider"></div>
	<div class="range-inputs">
		<label>From <input type="number" data-ref="inputs" name="price_min"></label>
		<label>To <input type="number" data-ref="inputs" name="price_max"></label>
	</div>
</div>`,
};
