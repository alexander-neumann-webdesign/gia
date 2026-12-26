import { scrollHint } from "../parts.mjs";

const services = [["Design", "Interfaces and systems"], ["Development", "WordPress and beyond"], ["Motion", "Details that explain"], ["Strategy", "What to build first"], ["Hosting", "Fast and monitored"], ["Support", "Updates and backups"]];

export default {
	name: "Reveal",
	description: "Tells the styles when an element scrolls into view. Hundreds of them share one observer.",
	keywords: "fade in on scroll animation stagger appear",
	notes: [
		"Everything is revealed from the start if the visitor prefers reduced motion.",
	],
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
${services
	.map(([title, text], i) => `${i === 2 ? "	<!--more-->\n" : ""}	<article class="reveal-item" style="--i: ${i}">\n		<h3>${title}</h3>\n		<p>${text}</p>\n	</article>`)
	.join("\n")}
	<!--/more-->
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; }
.cards article { padding: 1.5rem; border-radius: 16px; background: var(--color-soft); }
.cards p { margin: 0; color: var(--color-muted); }`,
};
