import { filterableList } from "../filterable-list.mjs";

export default filterableList({
	name: "FilterableListGSAP",
	description: "The same list for sites that use GSAP anyway: its Flip plugin moves the items.",
	icon: `<rect class="af" x="14" y="8" width="18" height="8" rx="4"/><rect x="36" y="8" width="18" height="8" rx="4"/><rect x="58" y="8" width="18" height="8" rx="4"/><path class="soft" d="M14 24h20v14H14z"/><path d="M14 24h20v14H14zM14 43h20v14H14z"/><path class="soft" d="m44 27 19-6 4 13-19 6z"/><path d="m44 27 19-6 4 13-19 6z"/><path d="M60 43h20v14H60z" stroke-dasharray="2 4"/><path class="a" d="M42 50c-4-2-5-8-2-12m-4 2 4-2 1 4"/>`,
	library: "GSAP",
	assets: [
		{ type: "script", id: "gsap", url: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" },
		{ type: "script", id: "Flip", url: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/Flip.min.js" },
	],
});
