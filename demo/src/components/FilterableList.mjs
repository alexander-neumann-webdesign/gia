import { filterableList } from "../filterable-list.mjs";

export default filterableList({
	name: "FilterableList",
	description: "Filters, searches and sorts a list. The items glide to their new place in a view transition, and the filters are part of the URL.",
	icon: `<rect class="af" x="14" y="8" width="18" height="8" rx="4"/><rect x="36" y="8" width="18" height="8" rx="4"/><rect x="58" y="8" width="18" height="8" rx="4"/><path class="soft" d="M14 24h20v14H14zM38 24h20v14H38z"/><path d="M14 24h20v14H14zM38 24h20v14H38zM14 43h20v14H14z"/><path d="M62 24h20v14H62zM38 43h20v14H38z" stroke-dasharray="2 4"/><path class="a" d="M72 42c0 6-4 9-10 9m3-3-3 3 3 3"/>`,
});
