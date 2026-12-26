import { scrollHint } from "../parts.mjs";

export default {
	name: "ImageHolder",
	description: "An image that moves more slowly than the page. The browser drives the parallax itself where it can, so it never lags behind.",
	keywords: "parallax scroll lazy loading fade in zoom",
	notes: [
		"The parallax runs on a scroll timeline, so the image moves in the same frame as the page even while scripts are busy. Browsers without it use scroll events.",
		"Without parallax if the visitor prefers reduced motion.",
	],
	layout: "full",
	height: 480,
	hint: "Scroll inside the preview.",
	options: {
		parallaxSpeed: { default: 0.3, min: -1, max: 1, step: 0.05, description: "How strong the effect is. 0 turns it off, and below 0 the image moves the other way." },
		parallaxDirection: { default: "vertical", choices: ["vertical", "horizontal"], description: "Where it moves while the page scrolls." },
		parallaxCssVar: { default: false, description: "Only sets --parallax-scroll-progress, for effects of your own in the SCSS." },
		startFromTop: { default: false, description: "For images at the top of the page: starts without an offset." },
	},
	styles: {
		"--image-fade": { default: 0.9, min: 0, max: 3, step: 0.1, unit: "s", description: "Time it takes to fade in once it has loaded." },
	},
	presets: [
		{ name: "Parallax", options: {} },
		{ name: "Sideways", options: { parallaxDirection: "horizontal", parallaxSpeed: 0.5 } },
		{ name: "Zoom", options: { parallaxCssVar: true } },
	],
	html: `<div data-component="ImageHolder" {{options}} style="aspect-ratio: 3 / 2">
	<img data-ref="img" src="../assets/img/art-8.svg" alt="Turned squares in blue and violet" width="1200" height="800" loading="lazy">
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `[data-component="ImageHolder"] { border-radius: 16px; }`,
};
