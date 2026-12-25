export default {
	name: "Modal",
	description: "A native dialog that fades in and out, with a link of its own: the ID in the URL opens it, and the back button closes it.",
	icon: `<rect class="soft" x="14" y="8" width="68" height="48" rx="3"/><rect class="p" x="28" y="18" width="40" height="28" rx="3"/><path d="M34 27h22M34 33h16"/><rect class="af" x="50" y="37" width="13" height="5" rx="1"/>`,
	layout: "center",
	height: 440,
	url: true,
	options: {
		closeOnOutsideClick: { default: true, live: true, description: "A click next to the dialog closes it." },
		closeOnEscape: { default: true, live: true, description: "The Escape key closes it." },
		trapBackButton: { default: true, description: "The browser's back button closes the dialog instead of leaving the page." },
		preventScroll: { default: true, live: true, description: "The page behind it doesn't scroll." },
	},
	styles: {
		"--modal-width": { default: 28, min: 16, max: 60, step: 1, unit: "rem", description: "It is never wider than the screen." },
		"--modal-duration": { default: 0.4, min: 0.1, max: 1.5, step: 0.05, unit: "s", description: "Time it takes to appear and disappear." },
		"--modal-shift": { default: 12, min: -80, max: 80, step: 2, unit: "px", description: "How far it moves while it fades." },
	},
	presets: [
		{ name: "Default", options: {} },
		{ name: "Has to be answered", options: { closeOnOutsideClick: false, closeOnEscape: false } },
	],
	html: `<!-- Triggers can be anywhere on the page -->
<button type="button" class="btn" data-modal-target="my-modal" aria-expanded="false" aria-controls="my-modal">Cancel booking</button>

<dialog data-component="Modal" id="my-modal" {{options}} aria-labelledby="modal-title">
	<button type="button" class="modal-close" data-ref="closeButton" aria-label="Close">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
	</button>
	<h2 id="modal-title">Cancel this booking?</h2>
	<p>Two adults to Norholm, Saturday at 9:00. You get the full fare back until Friday evening.</p>
	<!-- Every element with this ref closes it -->
	<button type="button" class="btn" data-ref="closeButton">Keep it</button>
</dialog>`,
};
