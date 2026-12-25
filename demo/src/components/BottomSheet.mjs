const departures = [
	["06:00", "Norholm"], ["06:35", "Little Skerry"], ["07:00", "Tangen"], ["07:20", "Norholm"], ["08:00", "Ytre Holme"], ["08:15", "Vannøy"],
	["09:00", "Norholm"], ["09:40", "Little Skerry"], ["10:00", "Tangen"], ["10:30", "Gull Rock"], ["11:00", "Norholm"], ["11:45", "Ytre Holme"],
];
const row = ([time, island]) => `				<li><strong>${time}</strong> ${island}</li>`;

export default {
	name: "BottomSheet",
	description: "A sheet that comes up from the bottom edge and can be dragged, thrown and caught halfway, like in a native app.",
	icon: `<rect x="32" y="4" width="32" height="56" rx="5"/><path class="af" d="M32 32a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v23a5 5 0 0 1-5 5H37a5 5 0 0 1-5-5z"/><path class="i" d="M44 33h8M38 42h20M38 48h14"/><path class="a" d="M76 44V28m-4 4 4-4 4 4"/>`,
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
	<button type="button" class="btn" data-bottom-sheet-target="my-sheet" aria-expanded="false" aria-controls="my-sheet">Show departures</button>
</div>

<div class="bottom-sheet" data-component="BottomSheet" id="my-sheet" {{options}} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
	<div data-ref="overlay" aria-hidden="true"></div>
	<div data-ref="drawer" tabindex="-1">
		<div data-ref="handle" aria-hidden="true"></div>
		<div data-ref="scrollable">
			<h2 id="sheet-title">Departures today</h2>
			<ul>
${departures.slice(0, 3).map(row).join("\n")}
				<!--more-->
${departures.slice(3).map(row).join("\n")}
				<!--/more-->
			</ul>
			<button type="button" class="btn" data-ref="closeBtn">Close</button>
		</div>
	</div>
</div>`,
	css: `[data-bottom-sheet-wrapper] { display: grid; place-items: center; }
.bottom-sheet ul { margin: 0 0 1.5rem; padding: 0; list-style: none; }
.bottom-sheet li { padding: 0.9rem 0; border-bottom: 1px solid var(--color-line); }
.bottom-sheet strong { display: inline-block; width: 5rem; font-variant-numeric: tabular-nums; }`,
};
