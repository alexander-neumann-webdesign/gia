export default {
	name: "CountUp",
	description: "Counts up to a number as soon as it can be seen. It reads the number, its unit and its format from the text.",
	keywords: "counter odometer statistics stats rolling digits animated number ticker",
	notes: [
		"Reads and writes other number formats such as `1.234,56` with the options `separator` and `decimal`.",
		"With `rolling`, [NumberFlow](https://number-flow.barvian.me/vanilla) rolls every digit to its place. It writes numbers like English, German, French or Swiss German. With any other `separator` and `decimal`, or if the library can't be loaded, the number counts.",
		"Shows the final number from the start if the visitor prefers reduced motion.",
	],
	layout: "center",
	height: 320,
	library: "NumberFlow",
	libraryOption: "rolling",
	assets: [
		{ type: "script", id: "number-flow-js", module: true, url: "https://cdn.jsdelivr.net/npm/number-flow@0.6.2/+esm" },
	],
	hint: "The button above the preview starts it again.",
	options: {
		duration: { default: 2000, min: 200, max: 10000, step: 100, unit: "ms", description: "Time from the first to the last number." },
		start: { default: 0, min: 0, max: 20000, step: 100, description: "Where it begins." },
		end: { default: null, type: "number", min: 0, max: 20000, step: 100, description: "Where it stops. Without it, the number in the text." },
		decimals: { default: 0, min: 0, max: 4, step: 1, description: "Digits after the decimal point. More if the text has more." },
		easing: { default: true, description: "Slows down towards the end." },
		useGrouping: { default: true, description: "Separates the thousands." },
		separator: { default: ",", description: "What it separates them with." },
		decimal: { default: ".", description: "The decimal point." },
		prefix: { default: "", description: "In front of the number, if the text doesn't have it." },
		suffix: { default: "", description: "Behind the number, if the text doesn't have it." },
		threshold: { default: 0.1, min: 0, max: 1, step: 0.05, description: "How much of it has to be visible: 1 is all of it." },
		rolling: { default: false, description: "Rolls the digits like an odometer instead of counting. Needs NumberFlow." },
		startOnMount: { default: false, description: "Doesn't wait until it is visible." },
	},
	attributes: {
		text: { default: "11,500+", description: "What the visitor reads without JavaScript." },
	},
	presets: [
		{ name: "11,500+", options: {} },
		{ name: "1.250,75 €", options: { separator: ".", decimal: "," }, attributes: { text: "1.250,75 €" } },
		{ name: "From the options", options: { start: 100, end: 250.5, decimals: 2, prefix: "$" }, attributes: { text: "$250.50" } },
		{ name: "Rolling digits", options: { rolling: true } },
	],
	html: `<p class="stat">
	<strong data-component="CountUp" {{options}}>{{text}}</strong>
	requests per second
</p>`,
	css: `.stat { margin: 0; color: var(--color-muted); font-size: 1.125rem; text-align: center; }
.stat strong { display: block; color: var(--color-text); font-size: clamp(3rem, 14vw, 6rem); font-weight: 450; line-height: 1.1; letter-spacing: -0.06em; }`,
};
