import { scrollHint } from "../parts.mjs";

export default {
	name: "ImageHolder",
	description: "An image that moves more slowly than the page. The browser drives the parallax itself where it can, so it never lags behind.",
	icon: `<rect x="26" y="16" width="44" height="32" rx="3"/><path class="soft" d="M26 40 40 26l12 12 6-6 12 12v1a3 3 0 0 1-3 3H29a3 3 0 0 1-3-3z"/><path d="M26 40 40 26l12 12 6-6 12 12"/><path class="a" d="M82 14v36m-4-4 4 4 4-4M78 18l4-4 4 4"/>`,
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
	<img data-ref="img" src="../assets/img/gallery-7.jpg" alt="Meadow in the evening sun" width="1200" height="800" loading="lazy">
</div>`,
	before: scrollHint(),
	after: scrollHint("And back up again"),
	css: `[data-component="ImageHolder"] { border-radius: 12px; }`,
};
