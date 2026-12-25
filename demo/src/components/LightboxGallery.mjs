const images = [
	[1, "Chairlift above the clouds"], [6, "Sea mark in calm water"], [4, "Cathedral behind a bridge at night"], [12, "Tuk-tuk from the front"],
	[7, "Meadow in the evening sun"], [9, "Bench in the fog"], [10, "Steel tower from below"], [5, "Vaulted ceiling"],
];
const link = ([number, alt]) => `	<a href="../assets/img/gallery-${number}.jpg" data-lightbox data-cropped="true" data-pswp-width="1200" data-pswp-height="800">
		<img src="../assets/img/gallery-${number}.jpg" alt="${alt}" width="1200" height="800" loading="lazy">
	</a>`;

export default {
	name: "LightboxGallery",
	description: "Opens the images of a gallery in PhotoSwipe, growing out of their thumbnails. Pinch, swipe and keyboard work, and so does the back button.",
	icon: `<path class="soft" d="M14 10h18v18H14zM39 10h18v18H39zM64 10h18v18H64zM14 36h18v18H14z"/><path d="M14 10h18v18H14zM39 10h18v18H39zM64 10h18v18H64zM14 36h18v18H14z"/><rect class="af" x="39" y="36" width="43" height="18"/><path class="i" d="m43 50 8-8 7 7 5-5 8 6"/>`,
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
		easing: { default: "cubic-bezier(0.75, 0, 0.25, 1)", description: "The curve of the animation." },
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
