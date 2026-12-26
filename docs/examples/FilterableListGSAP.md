<!-- Built by scripts/docs.mjs from demo/src/components/FilterableListGSAP.mjs and examples/FilterableListGSAP.php. Run `npm run build:docs` instead of editing it. -->

# FilterableListGSAP

The same list for sites that use GSAP anyway: its Flip plugin moves the items.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/FilterableListGSAP.html) · Files: [FilterableListGSAP.js](../../examples/FilterableListGSAP.js), [FilterableListGSAP.scss](../../examples/FilterableListGSAP.scss), [FilterableListGSAP.php](../../examples/FilterableListGSAP.php) · [How to use an example](readme.md#use-an-example)

**Needs** GSAP, which is loaded on demand. Put the [tags of the library](#library) on the page.

**Needs** the example [RangeSlider](RangeSlider.md), for the markup below.

## Markup

```html
<div data-component="FilterableListGSAP" data-options='{"defaultSort":"name:asc"}'>
	<!-- Refs inside of a nested component, here the RangeSlider, need the prefix. If one has it, all do. -->
	<div class="controls">
		<div class="filter-buttons">
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="*">All shapes</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="circle">Circle</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="square">Square</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="triangle">Triangle</button>
		</div>
		<select id="color-select" data-ref="FilterableListGSAP:filter" data-filter-type="color" aria-label="Colour">
			<option value="">All colours</option>
			<option value="red">Red</option>
			<option value="blue">Blue</option>
			<option value="green">Green</option>
			<option value="yellow">Yellow</option>
		</select>
		<input type="text" id="search-name" data-ref="FilterableListGSAP:filter" data-filter-type="name-includes" placeholder="Search by name" aria-label="Search by name">
		<div class="price-filter">
			<div>
				<label for="price-min"><output for="price-min">0</output> €</label>
				<label for="price-max"><output for="price-max">50</output> €</label>
			</div>
			<div data-component="RangeSlider" data-options='{"start":[0,50],"range":{"min":0,"max":50},"tooltips":false}'>
				<div data-ref="slider"></div>
				<input type="range" id="price-min" data-ref="FilterableListGSAP:filter" data-filter-type="price-min" min="0" max="50" value="0" aria-label="Lowest price" hidden>
				<input type="range" id="price-max" data-ref="FilterableListGSAP:filter" data-filter-type="price-max" min="0" max="50" value="50" aria-label="Highest price" hidden>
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
		<article class="item" data-ref="item" data-name="Apple" data-shape="circle" data-color="red" data-price="10">
			<div class="shape-visual" data-shape="circle" data-color="red"></div>
			<span class="item-name">Apple</span>
			<span class="price-tag">10 €</span>
		</article>
		<article class="item" data-ref="item" data-name="Box" data-shape="square" data-color="blue" data-price="20">
			<div class="shape-visual" data-shape="square" data-color="blue"></div>
			<span class="item-name">Box</span>
			<span class="price-tag">20 €</span>
		</article>
		<!-- … -->
	</div>
</div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="gsap" data-src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script id="Flip" data-src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/Flip.min.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultSort` | `""`, `"name:asc"`, `"name:desc"`, `"price:asc"`, `"price:desc"` | `""` | The order at the beginning: a data attribute and a direction. |
| `maxItemCount` | number | `-1` | How many are shown at first. -1 is all of them. |
| `staggerDelay` | number (ms) | `20` | Pause between two items that move. |
| `maxStaggerDelay` | number (ms) or `null` | `null` | The last item doesn't start later than that. null is twelve times staggerDelay. |
| `activeFilterClass` | string | `"is-active"` | The class of the filters that are in use. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-default-sort`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--item-width` | `150px` | The least width of an item. |
| `--item-gap` | `1rem` | Space between them. |

## Variants

**Show more**: `data-options='{"defaultSort":"name:asc","maxItemCount":6}'`

```html
<div data-component="FilterableListGSAP" data-options='{"defaultSort":"name:asc","maxItemCount":6}'>
	<!-- Refs inside of a nested component, here the RangeSlider, need the prefix. If one has it, all do. -->
	<div class="controls">
		<div class="filter-buttons">
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="*">All shapes</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="circle">Circle</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="square">Square</button>
			<button type="button" data-ref="FilterableListGSAP:filter" data-filter-type="shape" data-filter-value="triangle">Triangle</button>
		</div>
		<select id="color-select" data-ref="FilterableListGSAP:filter" data-filter-type="color" aria-label="Colour">
			<option value="">All colours</option>
			<option value="red">Red</option>
			<option value="blue">Blue</option>
			<option value="green">Green</option>
			<option value="yellow">Yellow</option>
		</select>
		<input type="text" id="search-name" data-ref="FilterableListGSAP:filter" data-filter-type="name-includes" placeholder="Search by name" aria-label="Search by name">
		<div class="price-filter">
			<div>
				<label for="price-min"><output for="price-min">0</output> €</label>
				<label for="price-max"><output for="price-max">50</output> €</label>
			</div>
			<div data-component="RangeSlider" data-options='{"start":[0,50],"range":{"min":0,"max":50},"tooltips":false}'>
				<div data-ref="slider"></div>
				<input type="range" id="price-min" data-ref="FilterableListGSAP:filter" data-filter-type="price-min" min="0" max="50" value="0" aria-label="Lowest price" hidden>
				<input type="range" id="price-max" data-ref="FilterableListGSAP:filter" data-filter-type="price-max" min="0" max="50" value="50" aria-label="Highest price" hidden>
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
		<article class="item" data-ref="item" data-name="Apple" data-shape="circle" data-color="red" data-price="10">
			<div class="shape-visual" data-shape="circle" data-color="red"></div>
			<span class="item-name">Apple</span>
			<span class="price-tag">10 €</span>
		</article>
		<article class="item" data-ref="item" data-name="Box" data-shape="square" data-color="blue" data-price="20">
			<div class="shape-visual" data-shape="square" data-color="blue"></div>
			<span class="item-name">Box</span>
			<span class="price-tag">20 €</span>
		</article>
		<!-- … -->
	</div>
	<button type="button" class="btn btn--quiet show-more" data-ref="showMoreBtn"><span data-ref="showMoreBtnCount"></span> more</button>
</div>
```

## WordPress

From the head of `examples/FilterableListGSAP.php`:

```text
List that can be filtered and sorted

get_template_part('template-parts/filterable-list', null, [
    'items' => [
        ['name' => 'Apple', 'shape' => 'circle', 'color' => 'red', 'price' => 10],
    ],
]);

Every data attribute of an item can be a filter: data-filter-type="shape" compares data-shape.
```
