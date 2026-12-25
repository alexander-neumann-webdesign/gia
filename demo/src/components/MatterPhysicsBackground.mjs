export default {
	name: "MatterPhysicsBackground",
	description: "Shapes that fall, bounce and can be thrown around behind the content of a section. It rests while it can't be seen.",
	icon: `<path d="M14 54h68"/><circle class="soft" cx="28" cy="45" r="9"/><circle cx="28" cy="45" r="9"/><path d="m42 54 9-16 9 16z"/><path class="soft" d="m62 40 12-5 5 12-12 5z"/><path d="m62 40 12-5 5 12-12 5z"/><circle class="af" cx="46" cy="16" r="7"/><path class="a" d="M34 8c-4 4-6 10-6 16M58 8c3 4 5 9 5 14"/>`,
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
		wallThickness: { default: 60, min: 20, max: 200, step: 10, unit: "px", description: "Outside of the section. More of it stops very fast shapes." },
	},
	presets: [
		{ name: "Default", options: {} },
		{ name: "Heavy", options: { shapeSize: 80, restitution: 0.1 } },
		{ name: "Rubber", options: { shapeSize: 24, restitution: 1, cursorSize: 60 } },
	],
	html: `<section class="physics-section" data-component="MatterPhysicsBackground" {{options}}>
	<canvas class="physics-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="physics-content">
		<h2>Everything floats</h2>
		<p>Except for what we have forgotten to tie down.</p>
		<!-- WCAG 2.2.2: everything that moves for longer than five seconds can be stopped -->
		<button type="button" class="btn" data-ref="pauseToggle">Pause</button>
	</div>
</section>`,
	css: `.physics-section { min-height: 100vh; }`,
};
