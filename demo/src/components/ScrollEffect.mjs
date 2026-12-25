import { scrollHint } from "../parts.mjs";

const cards = [["6:00", "The first boat leaves"], ["12:30", "Lunch on the upper deck"], ["19:00", "The last one comes back"]];

export default {
	name: "ScrollEffect",
	description: "Writes the scroll position of an element into a CSS variable, from 0 to 1. The effect itself is a line of SCSS.",
	icon: `<path class="soft" d="M20 26h16v24H20zM40 14h16v24H40zM60 20h16v24H60z"/><path d="M20 26h16v24H20zM40 14h16v24H40z"/><path class="af" d="M60 20h16v24H60z"/><path class="a" d="M88 10v44m-4-4 4 4 4-4"/>`,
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
			name: "Crossing",
			options: { reducedMotionProgress: 0.5 },
			html: `<div class="scroll-crossing" data-component="ScrollEffect" {{options}}>
	<svg width="260" height="110" viewBox="0 0 260 110" aria-hidden="true">
		<path d="M20 70h220l-22 34H42z" fill="var(--color-accent)"/>
		<path d="M56 44h130v26H56zM84 22h72v22H84zM128 4h16v18h-16z" fill="var(--color-text)"/>
	</svg>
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
${[1, 6, 12].map((number) => `	<img src="../assets/img/gallery-${number}.jpg" alt="" width="1200" height="800">`).join("\n")}
	<!--more-->
${[4, 7, 9].map((number) => `	<img src="../assets/img/gallery-${number}.jpg" alt="" width="1200" height="800">`).join("\n")}
	<!--/more-->
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `.scroll-columns img { width: 100%; height: auto; aspect-ratio: 3 / 4; border-radius: 10px; object-fit: cover; }
.scroll-crossing { margin-inline: -1.5rem; border-bottom: 2px solid var(--color-line); padding-bottom: 0; }
.scroll-stack { display: grid; place-content: center; margin-bottom: 2rem; border-radius: 16px; background: var(--color-soft); box-shadow: 0 -8px 30px rgb(9 24 34 / 0.12); text-align: center; }
.scroll-stack h2 { font-size: 4rem; font-stretch: 125%; }`,
};
