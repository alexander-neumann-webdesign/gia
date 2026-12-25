const slide = (number) => `			<div class="embla__slide" data-ref="slide">
				<figure><img src="../assets/img/gallery-${number}.jpg" alt="" width="1200" height="800"></figure>
			</div>`;

export default {
	name: "Slider",
	description: "A slider that can be swiped, dragged and moved with a trackpad, with dots, buttons and two effects.",
	icon: `<rect class="soft" x="8" y="16" width="16" height="26" rx="2"/><rect class="soft" x="72" y="16" width="16" height="26" rx="2"/><rect x="28" y="10" width="40" height="36" rx="3"/><path d="m28 38 12-12 10 10 7-7 11 11"/><circle class="af" cx="48" cy="55" r="3"/><circle cx="38" cy="55" r="2"/><circle cx="58" cy="55" r="2"/>`,
	layout: "full",
	height: 430,
	library: "Embla Carousel",
	assets: [
		{ type: "script", id: "vendor/embla/embla-carousel.umd-js", url: "https://unpkg.com/embla-carousel@8.6.0/embla-carousel.umd.js" },
		{ type: "script", id: "vendor/embla/embla-carousel-wheel-gestures.anweb.umd-js", url: "https://unpkg.com/embla-carousel-wheel-gestures@8.1.0/dist/embla-carousel-wheel-gestures.umd.js" },
	],
	options: {
		loop: { default: true, description: "The first slide follows the last one." },
		align: { default: "center", choices: ["start", "center", "end"], description: "Where the selected slide stops." },
		skipSnaps: { default: true, description: "A strong swipe may pass several slides." },
		tween: { default: false, description: "Slides fade and shrink the further they are from the middle." },
		parallax: { default: false, description: "The images move more slowly than their slides." },
		wheelGestures: { default: true, description: "Also moves with a trackpad or a horizontal wheel." },
	},
	styles: {
		"--slide-size": { default: 62, min: 20, max: 100, step: 1, unit: "%", description: "Width of a slide. 100 % shows one at a time." },
		"--slide-gap": { default: 1, min: 0, max: 4, step: 0.25, unit: "rem", description: "Space between the slides." },
	},
	presets: [
		{ name: "Default", options: {} },
		{ name: "Tween", options: { tween: true } },
		{ name: "Parallax", options: { parallax: true }, styles: { "--slide-size": 86 } },
		{ name: "Three in a row", options: { loop: false, align: "start" }, styles: { "--slide-size": 33 } },
	],
	html: `<div class="slider-wrapper" data-component="Slider" {{options}}>
	<div class="embla" data-ref="viewport">
		<div class="embla__container" data-ref="container">
${[1, 6].map(slide).join("\n")}
			<!--more-->
${[4, 7, 12, 9].map(slide).join("\n")}
			<!--/more-->
		</div>
	</div>
	<div class="slider-controls">
		<button type="button" class="slider-btn" data-ref="prevBtn" aria-label="Previous slide">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
		</button>
		<div class="embla__dots" data-ref="dotsContainer"></div>
		<button type="button" class="slider-btn" data-ref="nextBtn" aria-label="Next slide">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
		</button>
	</div>
</div>`,
};
