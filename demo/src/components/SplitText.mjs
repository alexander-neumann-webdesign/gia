const text = `<h2 data-component="SplitText" {{options}}>Good design is <em>quiet</em>. It answers at once and leaves the attention to what matters</h2>`;

export default {
	name: "SplitText",
	description: "Splits a text into lines, words or characters that can be animated one by one. Bold words, links and emoji survive it.",
	keywords: "text reveal headline masked animation stagger",
	notes: [
		"Screen readers get the text in one piece, with its links.",
		"Leaves the text in one piece for everyone if the visitor prefers reduced motion.",
	],
	layout: "center",
	height: 400,
	hint: "The button above the preview starts it again.",
	options: {
		split: { default: ["words"], choices: [["lines"], ["words"], ["words", "chars"], ["lines", "words", "chars"]], description: "The pieces that get an element and a number." },
		wrapLines: { default: false, description: "Puts every line into an element of its own. Needs lines." },
		once: { default: true, description: "Stays visible. Otherwise it starts again every time it scrolls into view." },
		threshold: { default: 0.1, min: 0, max: 1, step: 0.05, description: "How much has to be visible: 1 is all of it." },
		rootMargin: { default: "0px", description: "Makes the window larger or smaller, e.g. 0px 0px -200px for a later start." },
	},
	styles: {
		"--split-distance": { default: 0.6, min: -3, max: 3, step: 0.1, unit: "em", description: "How far the pieces move." },
		"--split-duration": { default: 0.6, min: 0.1, max: 3, step: 0.1, unit: "s", description: "Time each piece takes." },
		"--split-stagger": { default: 0.04, min: 0, max: 0.3, step: 0.01, unit: "s", description: "Pause between two pieces." },
	},
	presets: [
		{ name: "Words", options: {} },
		{ name: "Characters", options: { split: ["words", "chars"] }, styles: { "--split-stagger": 0.02 } },
		{ name: "Lines", options: { split: ["lines"], wrapLines: true }, styles: { "--split-distance": 1.2 } },
	],
	html: text,
	css: `h2 { max-width: 20ch; margin: 0; font-size: clamp(2rem, 7vw, 3.5rem); font-weight: 450; }`,
};
