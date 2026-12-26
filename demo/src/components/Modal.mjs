export default {
	name: "Modal",
	description: "A native dialog that fades in and out, with a link of its own: the ID in the URL opens it, and the back button closes it.",
	keywords: "popup overlay window",
	notes: [
		'Open or close it from JavaScript with its state: `gia.getComponentFromElement("my-modal").setState({ isOpen: true })`.',
		"Only fades if the visitor prefers reduced motion.",
		"`BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.",
	],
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
<button type="button" class="btn" data-modal-target="my-modal" aria-expanded="false" aria-controls="my-modal">Delete project</button>

<dialog data-component="Modal" id="my-modal" {{options}} aria-labelledby="modal-title">
	<button type="button" class="modal-close" data-ref="closeButton" aria-label="Close">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
	</button>
	<h2 id="modal-title">Delete this project?</h2>
	<p>All pages, images and statistics go with it. You can bring it back within 30 days.</p>
	<!-- Every element with this ref closes it -->
	<button type="button" class="btn" data-ref="closeButton">Keep it</button>
</dialog>`,
};
