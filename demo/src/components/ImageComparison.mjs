export default {
	name: "ImageComparison",
	description: "Two images on top of each other and a handle between them. Underneath is a range input, so it works with the keyboard too.",
	icon: `<rect x="14" y="10" width="68" height="44" rx="3"/><path class="soft" d="M17 10h31v44H17a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"/><path d="m14 46 16-16 12 12 10-10 30 22"/><path class="a" d="M48 6v52"/><circle class="af" cx="48" cy="32" r="8"/><path class="i" d="m46 29-3 3 3 3M50 29l3 3-3 3"/>`,
	layout: "wide",
	height: 500,
	options: {},
	attributes: {
		start: { default: 50, min: 0, max: 100, step: 1, unit: "%", description: "Where the handle is at the beginning." },
	},
	styles: {
		"--handle-size": { default: 44, min: 24, max: 96, step: 2, unit: "px", description: "Size of the handle." },
		"--handle-line": { default: 2, min: 0, max: 12, step: 1, unit: "px", description: "Width of the line." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<div class="image-comparison" data-component="ImageComparison">
	<div class="image-comparison__before"><img src="../assets/img/gallery-1.jpg" alt="Chairlift above the clouds, in black and white" width="1200" height="800" style="filter: grayscale(1) contrast(1.1)"></div>
	<div class="image-comparison__after"><img src="../assets/img/gallery-1.jpg" alt="The same chairlift in colour" width="1200" height="800"></div>
	<input type="range" class="image-comparison__slider" data-ref="slider" min="0" max="100" step="any" value="{{start}}" aria-label="Move to compare the images">
	<div class="image-comparison__handle" aria-hidden="true">
		<div class="image-comparison__handle-button">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"/></svg>
		</div>
	</div>
</div>`,
};
