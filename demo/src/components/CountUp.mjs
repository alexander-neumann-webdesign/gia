export default {
	name: "CountUp",
	description: "Counts up to a number as soon as it can be seen. It reads the number, its unit and its format from the text.",
	icon: `<path d="M14 54h68"/><path class="soft" d="M18 44h10v10H18zM34 36h10v18H34zM50 26h10v28H50z"/><path d="M18 54V44h10v10M34 54V36h10v18M50 54V26h10v28"/><path class="af" d="M66 12h10v42H66z"/><path class="a" d="m18 32 26-16m-8 0 8 0 0 0-3 7"/>`,
	layout: "center",
	height: 320,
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
		startOnMount: { default: false, description: "Doesn't wait until it is visible." },
	},
	attributes: {
		text: { default: "11,500+", description: "What the visitor reads without JavaScript." },
	},
	presets: [
		{ name: "11,500+", options: {} },
		{ name: "1.250,75 €", options: { separator: ".", decimal: "," }, attributes: { text: "1.250,75 €" } },
		{ name: "From the options", options: { start: 100, end: 250.5, decimals: 2, prefix: "$" }, attributes: { text: "$250.50" } },
	],
	html: `<p class="stat">
	<strong data-component="CountUp" {{options}}>{{text}}</strong>
	passengers a year
</p>`,
	css: `.stat { margin: 0; color: var(--color-muted); font-size: 1.125rem; text-align: center; }
.stat strong { display: block; color: var(--color-text); font-size: clamp(3rem, 14vw, 6rem); font-stretch: 112%; line-height: 1.1; letter-spacing: -0.03em; }`,
};
