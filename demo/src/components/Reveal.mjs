import { scrollHint } from "../parts.mjs";

const islands = [["Norholm", "35 minutes"], ["Little Skerry", "50 minutes"], ["Tangen", "1 hour 10"], ["Gull Rock", "On request"], ["Ytre Holme", "1 hour 25"], ["Vannøy", "2 hours"]];

export default {
	name: "Reveal",
	description: "Tells the styles when an element scrolls into view. Hundreds of them share one observer.",
	icon: `<path d="M14 12h68" stroke-dasharray="3 5"/><path class="soft" d="M16 34h18v18H16z"/><path d="M16 34h18v18H16z"/><path d="M40 28h18v18H40z"/><path class="af" d="M64 20h18v18H64z"/><path class="a" d="M73 56V46m-4 4 4-4 4 4"/>`,
	layout: "full",
	height: 460,
	hint: "Scroll down inside the preview.",
	options: {
		threshold: { default: 0.15, min: 0, max: 1, step: 0.05, description: "How much of the element has to be visible: 1 is all of it." },
		once: { default: true, description: "Stays visible. Otherwise it starts again every time." },
		rootMargin: { default: "0px", description: "Makes the window larger or smaller, e.g. 0px 0px -200px for a later start." },
	},
	styles: {
		"--reveal-distance": { default: 30, min: -200, max: 200, step: 5, unit: "px", description: "How far the items move." },
		"--reveal-duration": { default: 0.8, min: 0.1, max: 3, step: 0.1, unit: "s", description: "Time each of them takes." },
		"--reveal-stagger": { default: 0.12, min: 0, max: 0.6, step: 0.02, unit: "s", description: "Pause between two items." },
	},
	presets: [
		{ name: "Once", options: {} },
		{ name: "Every time", options: { once: false, threshold: 0.4 } },
	],
	html: `<div class="cards" data-component="Reveal" {{options}}>
${islands
	.map(([title, text], i) => `${i === 2 ? "	<!--more-->\n" : ""}	<article class="reveal-item" style="--i: ${i}">\n		<h3>${title}</h3>\n		<p>${text}</p>\n	</article>`)
	.join("\n")}
	<!--/more-->
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; }
.cards article { padding: 1.5rem; border-radius: 12px; background: var(--color-soft); }
.cards p { margin: 0; color: var(--color-muted); }`,
};
