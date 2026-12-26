const members = ["Ada Berger", "Ben Hofer", "Clara Winter", "David Moser", "Emma Gruber", "Felix Bauer", "Greta Huber", "Hannah Leitner", "Ivan Novak", "Julia Steiner", "Karl Fuchs", "Lena Eder"];
const row = (name, i) => `				<li><strong>${name}</strong> <span>${i % 3 ? "Editor" : "Admin"}</span></li>`;

export default {
	name: "BottomSheet",
	description: "A sheet that comes up from the bottom edge and can be dragged, thrown and caught halfway, like in a native app.",
	keywords: "drawer mobile panel swipe up",
	notes: [
		'Open or close it from JavaScript with its state: `gia.getComponentFromElement("my-sheet").setState({ isOpen: true })`.',
		"Fades instead of sliding if the visitor prefers reduced motion, and the page behind it isn't scaled.",
		"`BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.",
	],
	layout: "bare",
	height: 520,
	hint: "Open the sheet, then drag it by its handle. The options also change while it is open.",
	url: true,
	options: {
		scaleBackground: { default: false, live: true, description: "Moves the page back while the sheet is open. Needs an element with data-bottom-sheet-wrapper." },
		closeThreshold: { default: 0.25, min: 0.05, max: 0.95, step: 0.05, live: true, description: "How much of its height the sheet has to be dragged down to close." },
		velocityThreshold: { default: 0.4, min: 0.05, max: 2, step: 0.05, unit: "px/ms", live: true, description: "Faster than that, and it closes no matter how far it was dragged." },
		dampTop: { default: 0.15, min: 0, max: 1, step: 0.05, live: true, description: "How far it follows when dragged up beyond its end. 0 doesn't move at all." },
		closeOnOutsideClick: { default: true, live: true, description: "A click on the page behind it closes the sheet." },
		closeOnEscape: { default: true, live: true, description: "The Escape key closes it." },
		preventScroll: { default: true, description: "The page behind it doesn't scroll." },
		trapBackButton: { default: true, description: "The browser's back button closes the sheet instead of leaving the page." },
	},
	styles: {
		"--bs-scale": { default: 0.95, min: 0.7, max: 1, step: 0.01, description: "Size of the page behind the sheet." },
		"--bs-radius": { default: 12, min: 0, max: 48, step: 1, unit: "px", description: "Its corners." },
		"--bs-offset": { default: 14, min: 0, max: 48, step: 1, unit: "px", description: "How far it moves down." },
		"--bs-opacity": { default: 0.4, min: 0, max: 0.9, step: 0.05, description: "How dark it gets." },
	},
	presets: [
		{ name: "Scaled page", options: { scaleBackground: true } },
		{ name: "Overlay only", options: {} },
	],
	html: `<!-- For scaleBackground: everything that moves back while the sheet is open -->
<div data-bottom-sheet-wrapper>
	<button type="button" class="btn" data-bottom-sheet-target="my-sheet" aria-expanded="false" aria-controls="my-sheet">Show members</button>
</div>

<div class="bottom-sheet" data-component="BottomSheet" id="my-sheet" {{options}} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
	<div data-ref="overlay" aria-hidden="true"></div>
	<div data-ref="drawer" tabindex="-1">
		<div data-ref="handle" aria-hidden="true"></div>
		<div data-ref="scrollable">
			<h2 id="sheet-title">Team members</h2>
			<ul>
${members.slice(0, 3).map(row).join("\n")}
				<!--more-->
${members.slice(3).map(row).join("\n")}
				<!--/more-->
			</ul>
			<button type="button" class="btn" data-ref="closeBtn">Close</button>
		</div>
	</div>
</div>`,
	css: `[data-bottom-sheet-wrapper] { display: grid; place-items: center; }
.bottom-sheet ul { margin: 0 0 1.5rem; padding: 0; list-style: none; }
.bottom-sheet li { display: flex; justify-content: space-between; padding: 0.9rem 0; border-bottom: 1px solid var(--color-line); }
.bottom-sheet strong { font-weight: 500; }
.bottom-sheet li span { color: var(--color-muted); }`,
};
