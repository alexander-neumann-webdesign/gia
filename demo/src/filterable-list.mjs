/** The three variants of the filterable list only differ in how they animate. */

const items = [
	["Apple", "circle", "red", 10], ["Box", "square", "blue", 20], ["Blueberry", "circle", "blue", 5], ["Tree", "triangle", "green", 15],
	["Sun", "circle", "yellow", 50], ["Brick", "square", "red", 2], ["Tent", "triangle", "blue", 30], ["Grass", "square", "green", 8],
	["Lime", "circle", "green", 6], ["Yield sign", "triangle", "red", 40], ["Sticky note", "square", "yellow", 1], ["Cheese", "triangle", "yellow", 12],
];
const item = ([name, shape, color, price]) => `		<article class="item" data-ref="item" data-name="${name}" data-shape="${shape}" data-color="${color}" data-price="${price}">
			<div class="shape-visual" data-shape="${shape}" data-color="${color}"></div>
			<span class="item-name">${name}</span>
			<span class="price-tag">${price} €</span>
		</article>`;

const markup = (component, showMore = "") => `<div data-component="${component}" {{options}}>
	<!-- Refs inside of a nested component, here the RangeSlider, need the prefix. If one has it, all do. -->
	<div class="controls">
		<div class="filter-buttons">
			<button type="button" data-ref="${component}:filter" data-filter-type="shape" data-filter-value="*">All shapes</button>
			<button type="button" data-ref="${component}:filter" data-filter-type="shape" data-filter-value="circle">Circle</button>
			<button type="button" data-ref="${component}:filter" data-filter-type="shape" data-filter-value="square">Square</button>
			<button type="button" data-ref="${component}:filter" data-filter-type="shape" data-filter-value="triangle">Triangle</button>
		</div>
		<select id="color-select" data-ref="${component}:filter" data-filter-type="color" aria-label="Colour">
			<option value="">All colours</option>
			<option value="red">Red</option>
			<option value="blue">Blue</option>
			<option value="green">Green</option>
			<option value="yellow">Yellow</option>
		</select>
		<input type="text" id="search-name" data-ref="${component}:filter" data-filter-type="name-includes" placeholder="Search by name" aria-label="Search by name">
		<div class="price-filter">
			<div>
				<label for="price-min"><output for="price-min">0</output> €</label>
				<label for="price-max"><output for="price-max">50</output> €</label>
			</div>
			<div data-component="RangeSlider" data-options='{"start":[0,50],"range":{"min":0,"max":50},"tooltips":false}'>
				<div data-ref="slider"></div>
				<input type="range" id="price-min" data-ref="${component}:filter" data-filter-type="price-min" min="0" max="50" value="0" aria-label="Lowest price" hidden>
				<input type="range" id="price-max" data-ref="${component}:filter" data-filter-type="price-max" min="0" max="50" value="50" aria-label="Highest price" hidden>
			</div>
		</div>
		<select data-ref="sorter" aria-label="Sort by">
			<option value="name:asc">Name (A-Z)</option>
			<option value="name:desc">Name (Z-A)</option>
			<option value="price:asc">Price (low to high)</option>
			<option value="price:desc">Price (high to low)</option>
		</select>
	</div>
	<div class="results-announcer" data-ref="announcer" aria-live="polite">
		<span data-ref="announcerSingular" hidden><span data-ref="announcerCount">1</span> item</span>
		<span data-ref="announcerPlural"><span data-ref="announcerCount">12</span> items</span>
		<span data-ref="announcerEmpty" hidden>Nothing matches. <button type="button" class="btn btn--quiet" data-ref="resetBtn">Reset filters</button></span>
	</div>
	<div class="grid" data-ref="container">
${items.slice(0, 2).map(item).join("\n")}
		<!--more-->
${items.slice(2).map(item).join("\n")}
		<!--/more-->
	</div>${showMore}
</div>`;

const showMore = `
	<button type="button" class="btn btn--quiet show-more" data-ref="showMoreBtn"><span data-ref="showMoreBtnCount"></span> more</button>`;

export const filterableList = ({ name, ...component }) => ({
	name,
	layout: "full",
	height: 560,
	url: true,
	uses: ["RangeSlider"],
	options: {
		defaultSort: { default: "", choices: ["", "name:asc", "name:desc", "price:asc", "price:desc"], description: "The order at the beginning: a data attribute and a direction." },
		maxItemCount: { default: -1, min: -1, max: 12, step: 1, description: "How many are shown at first. -1 is all of them." },
		staggerDelay: { default: 20, min: 0, max: 200, step: 5, unit: "ms", live: true, description: "Pause between two items that move." },
		maxStaggerDelay: { default: null, type: "number", min: 0, max: 2000, step: 50, unit: "ms", live: true, description: "The last item doesn't start later than that. null is twelve times staggerDelay." },
		activeFilterClass: { default: "is-active", description: "The class of the filters that are in use." },
	},
	styles: {
		"--item-width": { default: 150, min: 80, max: 400, step: 10, unit: "px", description: "The least width of an item." },
		"--item-gap": { default: 1, min: 0, max: 4, step: 0.25, unit: "rem", description: "Space between them." },
	},
	presets: [
		{ name: "All items", options: { defaultSort: "name:asc" } },
		{ name: "Show more", options: { defaultSort: "name:asc", maxItemCount: 6 }, html: markup(name, showMore) },
	],
	html: markup(name),
	...component,
});
