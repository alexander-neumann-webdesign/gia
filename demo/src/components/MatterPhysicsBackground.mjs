const palette = ["#3355ff", "#8ea2ff", "#ff6f7d", "#ffb93d", "#22c08b"];

export default {
	name: "MatterPhysicsBackground",
	description: "Shapes that fall, bounce and can be thrown around behind the content of a section. It rests while it can't be seen.",
	keywords: "falling objects gravity 2d matter.js footer",
	notes: [
		"Moves at the same speed at every refresh rate.",
	],
	layout: "bare",
	height: 520,
	hint: "Click to drop a shape, or drag one of them.",
	library: "Matter.js",
	assets: [{ type: "script", id: "matter-js-script", url: "https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js" }],
	options: {
		shapeSize: { default: 40, min: 10, max: 120, step: 2, unit: "px", description: "Size of the shapes. Each is a little different." },
		restitution: { default: 0.8, min: 0, max: 1.05, step: 0.05, description: "How much they bounce. Above 1 they never stop." },
		density: { default: 0.04, min: 0.001, max: 0.2, step: 0.001, description: "How heavy they are when they hit each other." },
		cursorSize: { default: 20, min: 0, max: 120, step: 5, unit: "px", description: "How large the mouse is that pushes them away." },
		colors: { default: [], type: "json", rows: 2, description: "The colours of the shapes. Without any, each has a random one." },
		wallThickness: { default: 60, min: 20, max: 200, step: 10, unit: "px", description: "Outside of the section. More of it stops very fast shapes." },
	},
	presets: [
		{ name: "Default", options: { colors: palette } },
		{ name: "Heavy", options: { shapeSize: 80, restitution: 0.1, colors: palette } },
		{ name: "Rubber", options: { shapeSize: 24, restitution: 1, cursorSize: 60, colors: palette } },
	],
	html: `<section class="physics-section" data-component="MatterPhysicsBackground" {{options}}>
	<canvas class="physics-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="physics-content">
		<h2>Playful by nature</h2>
		<p>Pick up a shape, throw it, or click for another one.</p>
		<!-- WCAG 2.2.2: everything that moves for longer than five seconds can be stopped -->
		<button type="button" class="btn" data-ref="pauseToggle">Pause</button>
	</div>
</section>`,
	css: `.physics-section { min-height: 100vh; }`,
};
