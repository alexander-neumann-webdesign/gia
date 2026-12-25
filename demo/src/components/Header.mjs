import { article } from "../parts.mjs";

export default {
	name: "Header",
	description: "A site header that gets out of the way while scrolling down and comes back as soon as the visitor scrolls up.",
	icon: `<rect x="14" y="8" width="68" height="48" rx="3"/><path class="af" d="M14 11a3 3 0 0 1 3-3h62a3 3 0 0 1 3 3v9H14z"/><path d="M24 30h48M24 38h48M24 46h28"/><path class="a" d="M88 34v14m-4-4 4 4 4-4M88 30V16m-4 4 4-4 4 4"/>`,
	layout: "page",
	height: 460,
	hint: "Scroll inside the preview, down and up again.",
	options: {
		scrollEvents: { default: false, description: "Follows the scroll position. Everything below needs it." },
		hideOnScroll: { default: true, live: true, description: "Hides the header while scrolling down." },
		hideThreshold: { default: 50, min: 0, max: 400, step: 10, unit: "px", live: true, description: "How far the page has to be scrolled before the header may hide." },
		showAtBottom: { default: false, live: true, description: "Shows the header again at the very end of the page." },
		scrubTransition: { default: false, description: "Sets --header-progress from 0 to 1, so the styles follow the scroll position." },
		scrollThreshold: { default: 50, min: 10, max: 400, step: 10, unit: "px", description: "The distance over which --header-progress runs from 0 to 1." },
	},
	styles: {
		"--header-padding": { default: 1.75, min: 0.5, max: 4, step: 0.25, unit: "rem", description: "Height at the top of the page." },
		"--header-padding-scrolled": { default: 0.75, min: 0, max: 2, step: 0.25, unit: "rem", description: "Height once the page is scrolled." },
	},
	presets: [
		{ name: "Hide on scroll", options: { scrollEvents: true } },
		{ name: "Always visible", options: { scrollEvents: true, hideOnScroll: false } },
		{ name: "Scrubbed", options: { scrollEvents: true, hideOnScroll: false, scrubTransition: true, scrollThreshold: 200 } },
	],
	html: `<header data-component="Header" id="main-header" {{options}}>
	<div class="header-inner">
		<a class="logo" href="/">Skerry Line</a>
		<nav aria-label="Main">
			<a href="/timetable">Timetable</a>
			<a href="/islands">Islands</a>
			<a href="/tickets">Tickets</a>
		</nav>
	</div>
</header>`,
	after: article(),
};
