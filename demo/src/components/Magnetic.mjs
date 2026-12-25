export default {
	name: "Magnetic",
	description: "Pulls a button towards the mouse and lets it spring back. The text inside moves a little further than the button.",
	icon: `<path d="M20 20v14a14 14 0 0 0 28 0V20" stroke-width="7"/><path class="a" d="M20 20v-6M48 20v-6" stroke-width="7" stroke-linecap="butt"/><path class="a" d="m62 40 14 12-7 1-3 6zM60 16h10M58 24h14"/>`,
	layout: "center",
	height: 400,
	hint: "Move the mouse over the button and away again. The options change while it moves.",
	options: {
		strength: { default: 0.6, min: 0, max: 1.5, step: 0.05, live: true, description: "How far the button follows the mouse. 1 stays right under it." },
		textStrength: { default: 0.075, min: 0, max: 1, step: 0.025, live: true, description: "How much further the text moves." },
		lerp: { default: 0.1, min: 0.01, max: 1, step: 0.01, live: true, description: "How quickly it gets there. 1 is at once." },
		spring: { default: 0.1, min: 0.01, max: 0.5, step: 0.01, live: true, description: "How hard it is pulled back when the mouse leaves." },
		friction: { default: 0.5, min: 0.1, max: 0.98, step: 0.02, live: true, description: "How long it swings: closer to 1 is longer." },
	},
	styles: {
		"--magnetic-reach": { default: 2, min: 0, max: 8, step: 0.5, unit: "rem", description: "How far around the button it already reacts." },
	},
	presets: [
		{ name: "Default", options: { textStrength: 0.25 } },
		{ name: "Heavy", options: { strength: 0.3, lerp: 0.05, spring: 0.03, friction: 0.7 } },
		{ name: "Wobbly", options: { strength: 0.9, textStrength: 0.4, spring: 0.12, friction: 0.88 } },
	],
	html: `<div class="magnetic-wrap" data-component="Magnetic" {{options}}>
	<button type="button" class="btn" data-ref="element">
		<!-- Optional: moves further than the button -->
		<span data-ref="text">Book a trip</span>
	</button>
</div>`,
	css: `.btn { padding: 1.5rem 3rem; border-radius: 100px; font-size: 1.25rem; }`,
};
