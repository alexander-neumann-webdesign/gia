import { article } from "../parts.mjs";

export default {
	name: "OffCanvasMenu",
	description: "A menu that slides in from the side. Until it is closed, neither the mouse nor the keyboard reaches the page behind it.",
	icon: `<rect x="14" y="8" width="68" height="48" rx="3"/><path class="af" d="M17 8h25v48H17a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z"/><path class="i" d="M21 20h14M21 28h14M21 36h9"/><path d="M52 20h20M52 28h20M52 36h12"/>`,
	layout: "page",
	height: 460,
	options: {
		closeOnOutsideClick: { default: true, live: true, description: "A click next to the menu closes it." },
		closeOnEscape: { default: true, live: true, description: "The Escape key closes it." },
		trapBackButton: { default: true, live: true, description: "The browser's back button closes the menu instead of leaving the page." },
		preventScroll: { default: true, live: true, description: "Stops Lenis, if the page uses it, while the menu is open." },
		mainContentSelector: { default: "main", description: "What becomes inert while the menu is open." },
		skipSwupAnimation: { default: false, live: true, description: "Skips the page transition of Swup for links in the menu." },
	},
	styles: {
		"--off-canvas-width": { default: 340, min: 240, max: 640, step: 10, unit: "px", description: "Width of the menu. It never covers the whole screen." },
		"--off-canvas-duration": { default: 0.4, min: 0.1, max: 1.5, step: 0.05, unit: "s", description: "Time it takes to slide in." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<header class="site-header">
	<button type="button" data-offcanvas-target="main-menu" aria-label="Open menu" aria-expanded="false" aria-controls="main-menu">
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
	</button>
</header>

<!-- Outside of <main>: the main content becomes inert while the menu is open -->
<div data-component="OffCanvasMenu" id="main-menu" {{options}} role="dialog" aria-modal="true" aria-label="Main navigation" aria-hidden="true">
	<div class="offcanvas-content">
		<button type="button" data-ref="closeButtons" aria-label="Close menu">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
		</button>
		<nav>
			<ul>
				<li><a href="/timetable">Timetable</a></li>
				<li><a href="/islands">Islands</a></li>
				<li><a href="/tickets">Tickets</a></li>
				<li><a href="/contact">Contact</a></li>
			</ul>
		</nav>
	</div>
</div>`,
	after: `<main>\n${article({ count: 3 })}\n</main>`,
	css: `.site-header { position: absolute; top: 1.25rem; left: 1.5rem; }`,
};
