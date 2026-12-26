import { filterableList } from "../filterable-list.mjs";

export default filterableList({
	name: "FilterableListGSAP",
	description: "The same list for sites that use GSAP anyway: its Flip plugin moves the items.",
	keywords: "filter sort search grid isotope portfolio products shop flip",
	library: "GSAP",
	assets: [
		{ type: "script", id: "gsap", url: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" },
		{ type: "script", id: "Flip", url: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/Flip.min.js" },
	],
});
