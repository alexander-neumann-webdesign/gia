export default {
	name: "CustomCursor",
	description: "Replaces the mouse cursor with one that shows text, images or icons, and that snaps to buttons.",
	icon: `<rect x="14" y="16" width="34" height="32" rx="3"/><path d="M20 26h20M20 32h14"/><circle class="af" cx="64" cy="34" r="19"/><path class="i" d="M55 31h18M58 37h12"/>`,
	layout: "full",
	height: 460,
	hint: "Move the mouse over the cards. Touch screens keep their normal behaviour.",
	options: {
		friction: { default: 0.8, min: 0.05, max: 1, step: 0.05, live: true, description: "How directly the cursor follows the mouse. 1 is without any delay." },
		magneticStrength: { default: 0.3, min: 0, max: 1, step: 0.05, live: true, description: "How far data-magnetic elements move towards the mouse." },
		magneticPadding: { default: 40, min: 0, max: 150, step: 5, unit: "px", live: true, description: "Distance at which they start to be attracted." },
		skewing: { default: 3, min: 0, max: 10, step: 0.5, live: true, description: "How much the dot stretches in the direction it moves." },
		skewingText: { default: 0, min: 0, max: 10, step: 0.5, live: true, description: "The same while it shows a text, which gets hard to read." },
		skewingIcon: { default: 0, min: 0, max: 10, step: 0.5, live: true, description: "The same while it shows an icon." },
		skewingMedia: { default: 0, min: 0, max: 10, step: 0.5, live: true, description: "The same while it shows an image or a video." },
	},
	styles: {
		"--cursor-size": { default: 18, min: 6, max: 60, step: 2, unit: "px", description: "Size of the dot." },
		"--cursor-size-active": { default: 96, min: 40, max: 200, step: 4, unit: "px", description: "Size while it shows something." },
	},
	presets: [
		{ name: "Responsive", options: {} },
		{ name: "Slow and elastic", options: { friction: 0.15, skewing: 8, magneticStrength: 0.6 } },
	],
	html: `<div class="cards">
	<article data-cursor-text="Read more">Text</article>
	<article data-cursor-img="../assets/img/gallery-1.jpg">Image</article>
	<article data-cursor-icon="icon-play">Icon</article>
	<article><button type="button" class="btn" data-magnetic>Magnetic</button></article>
	<article data-cursor-stick>Stick</article>
</div>

<!-- Once per page, outside of the content -->
<div class="custom-cursor" data-component="CustomCursor" {{options}} data-cursor-state="default" aria-hidden="true">
	<div class="custom-cursor__dot" data-ref="dot">
		<span class="custom-cursor__text" data-ref="text"></span>
		<div class="custom-cursor__media-box" data-ref="mediaBox"></div>
		<div class="custom-cursor__icon" data-ref="icon"></div>
	</div>
</div>`,
	after: `<svg hidden><symbol id="icon-play" viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></symbol></svg>`,
	css: `.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; }
.cards article { display: grid; place-items: center; min-height: 11.5rem; border-radius: 12px; background: var(--color-soft); font-weight: 600; }`,
};
