export default {
	name: "ImageComparison",
	description: "Two images on top of each other and a handle between them. Underneath is a range input, so it works with the keyboard too.",
	keywords: "before after split slider",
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
	<div class="image-comparison__before"><img src="../assets/img/website-wireframe.svg" alt="Wireframe of a website" width="1200" height="800"></div>
	<div class="image-comparison__after"><img src="../assets/img/website-design.svg" alt="The finished design of the same page" width="1200" height="800"></div>
	<input type="range" class="image-comparison__slider" data-ref="slider" min="0" max="100" step="any" value="{{start}}" aria-label="Move to compare the images">
	<div class="image-comparison__handle" aria-hidden="true">
		<div class="image-comparison__handle-button">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"/></svg>
		</div>
	</div>
</div>`,
};
