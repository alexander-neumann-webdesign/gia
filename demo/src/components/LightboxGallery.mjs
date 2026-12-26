const images = [
	[1, "Open rings in white and pink on blue"], [2, "Blue bars like an equaliser"], [3, "Three discs that mix their colours"], [4, "Green stripes"],
	[5, "Grid of dots"], [6, "Quarter circles in a checkerboard"], [7, "Arcs in white on pink"], [8, "Turned squares in blue and violet"],
];
const link = ([number, alt]) => `	<a href="../assets/img/art-${number}.svg" data-lightbox data-cropped="true" data-pswp-width="1200" data-pswp-height="800">
		<img src="../assets/img/art-${number}.svg" alt="${alt}" width="1200" height="800" loading="lazy">
	</a>`;

export default {
	name: "LightboxGallery",
	description: "Opens the images of a gallery in PhotoSwipe, growing out of their thumbnails. Pinch, swipe and keyboard work, and so does the back button. PhotoSwipe is only loaded once a visitor gets to the gallery with the mouse, a finger or the keyboard.",
	keywords: "photos zoom popup fullscreen",
	notes: [
		"`BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.",
	],
	layout: "full",
	height: 480,
	library: "PhotoSwipe",
	assets: [
		{ type: "style", id: "photoswipe-css", url: "https://unpkg.com/photoswipe@5.4.3/dist/photoswipe.css" },
		{ type: "script", id: "photoswipe-js", url: "https://unpkg.com/photoswipe@5.4.3/dist/umd/photoswipe.umd.min.js" },
		{ type: "script", id: "photoswipe-lightbox-js", url: "https://unpkg.com/photoswipe@5.4.3/dist/umd/photoswipe-lightbox.umd.min.js" },
	],
	options: {
		showHideAnimationType: { default: "zoom", choices: ["zoom", "fade", "none"], description: "How an image opens and closes." },
		showAnimationDuration: { default: 360, min: 0, max: 1500, step: 20, unit: "ms", description: "Time it takes to open." },
		hideAnimationDuration: { default: 300, min: 0, max: 1500, step: 20, unit: "ms", description: "Time it takes to close." },
		bgOpacity: { default: 0.96, min: 0, max: 1, step: 0.02, description: "How much of the page shines through: 1 is nothing." },
		padding: { default: { top: 48, bottom: 48, left: 12, right: 12 }, type: "json", rows: 2, description: "Space around the image in pixels." },
		easing: { default: "var(--ease-in-out, ease-in-out)", description: "The curve of the animation. A custom property works as well." },
	},
	undocumented: ["arrowPrevSVG", "arrowNextSVG", "closeSVG", "zoomSVG"],
	more: "Also arrowPrevSVG, arrowNextSVG, closeSVG and zoomSVG for icons of your own, and every other option of PhotoSwipe.",
	styles: {
		"--gallery-item": { default: 160, min: 80, max: 400, step: 10, unit: "px", description: "The least width of a thumbnail." },
		"--gallery-gap": { default: 0.75, min: 0, max: 3, step: 0.25, unit: "rem", description: "Space between them." },
	},
	presets: [
		{ name: "Zoom", options: {} },
		{ name: "Fade", options: { showHideAnimationType: "fade", bgOpacity: 0.8 } },
	],
	html: `<div data-component="LightboxGallery" {{options}}>
${images.slice(0, 2).map(link).join("\n")}
	<!--more-->
${images.slice(2).map(link).join("\n")}
	<!--/more-->
</div>`,
};
