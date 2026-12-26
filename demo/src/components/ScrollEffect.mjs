import { scrollHint } from "../parts.mjs";

const cards = [["Discover", "What the site has to do, and for whom"], ["Design", "One system instead of thirty layouts"], ["Build", "Fast, accessible, easy to maintain"]];

export default {
	name: "ScrollEffect",
	description: "Writes the scroll position of an element into a CSS variable, from 0 to 1. The effect itself is a line of SCSS.",
	keywords: "parallax sticky stacking cards horizontal progress bar scrub",
	notes: [
		"Set `reducedMotionProgress`, e.g. to `0.5`, to hold the progress there if the visitor prefers reduced motion.",
	],
	layout: "full",
	height: 480,
	hint: "Scroll inside the preview.",
	options: {
		startFromTop: { default: false, description: "Starts at 0 when the element reaches the top of the window, not when it enters at the bottom." },
		reducedMotionProgress: { default: null, type: "number", min: 0, max: 1, step: 0.05, description: "Where it stays for visitors who prefer less motion, e.g. 0.5. null keeps it running, for progress bars." },
		cssVar: { default: "--scroll-progress", description: "The name of the variable. The SCSS has to use the same one." },
		threshold: { default: 0.15, min: 0, max: 1, step: 0.05, description: "How much has to be visible for data-is-inview, for effects that only start once." },
		rootMargin: { default: "0px", description: "Makes the window larger or smaller for data-is-inview." },
	},
	styles: {
		"--columns-shift": { default: 160, min: 0, max: 600, step: 10, unit: "px", description: "How far the columns move apart." },
	},
	presets: [
		{ name: "Columns", options: { reducedMotionProgress: 0.5 } },
		{
			name: "Sideways",
			options: { reducedMotionProgress: 0.5 },
			html: `<div class="scroll-crossing" data-component="ScrollEffect" {{options}}>
	<strong>Moves with the page</strong>
</div>`,
		},
		{
			name: "Stack",
			options: { startFromTop: true, reducedMotionProgress: 0 },
			html: cards
				.map(([time, text]) => `<div class="scroll-stack" data-component="ScrollEffect" {{options}}>\n	<h2>${time}</h2>\n	<p>${text}</p>\n</div>`)
				.join("\n"),
		},
	],
	html: `<div class="scroll-columns" data-component="ScrollEffect" {{options}}>
${[1, 3, 2].map((number) => `	<img src="../assets/img/art-${number}.svg" alt="" width="1200" height="800">`).join("\n")}
	<!--more-->
${[6, 4, 5].map((number) => `	<img src="../assets/img/art-${number}.svg" alt="" width="1200" height="800">`).join("\n")}
	<!--/more-->
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `.scroll-columns img { width: 100%; height: auto; aspect-ratio: 3 / 4; border-radius: 14px; object-fit: cover; }
.scroll-crossing { margin-inline: -1.5rem; }
.scroll-crossing strong { display: block; font-size: clamp(3rem, 14vw, 7rem); font-weight: 450; line-height: 1.1; letter-spacing: -0.06em; }
.scroll-stack { display: grid; place-content: center; margin-bottom: 2rem; border: 1px solid var(--color-line); border-radius: 20px; background: var(--color-surface); text-align: center; }
.scroll-stack h2 { font-size: 4rem; font-weight: 450; letter-spacing: -0.06em; }`,
};
