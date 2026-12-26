<!-- Built by scripts/docs.mjs from demo/src/components/RangeSlider.mjs and examples/RangeSlider.php. Run `npm run build:docs` instead of editing it. -->

# RangeSlider

A slider with one or two handles that stays in step with number inputs, so forms and filters can use it like any other field.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/RangeSlider.html) · Files: [RangeSlider.js](../../examples/RangeSlider.js), [RangeSlider.scss](../../examples/RangeSlider.scss), [RangeSlider.php](../../examples/RangeSlider.php) · [How to use an example](readme.md#use-an-example)

**Needs** noUiSlider, which is loaded on demand. Put the [tags of the library](#library) on the page.

- Like a native range input, the inputs send `input` while a handle moves and `change` once it is released.

## Markup

```html
<div data-component="RangeSlider" data-options='{"start":[20,80]}'>
	<div data-ref="slider"></div>
	<div class="range-inputs">
		<label>From <input type="number" data-ref="inputs" name="price_min"></label>
		<label>To <input type="number" data-ref="inputs" name="price_max"></label>
	</div>
</div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<link id="nouislider-css" rel="stylesheet" data-href="https://unpkg.com/nouislider@15.8.1/dist/nouislider.min.css">
<script id="nouislider-js" data-src="https://unpkg.com/nouislider@15.8.1/dist/nouislider.min.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `start` | array | `[0,100]` | Where the handles are at the beginning. One number for each. |
| `range` | object | `{"min":0,"max":100}` | From where to where it goes. |
| `step` | number | `1` | The numbers in between. Also decides about the decimal places. |
| `connect` | `true`, `false`, `"lower"`, `"upper"` | `true` | What is filled: between two handles, or on one side of a single one. |
| `tooltips` | boolean | `true` | Shows the number above every handle. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-step`. Lists only work as JSON.

Also every other option of noUiSlider that can be written as JSON, e.g. margin, limit or pips.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--range-track` | `6px` | Height of the track. |
| `--range-handle` | `24px` | Size of the handles. |

## Variants

**Single value**: `data-options='{"start":[5],"range":{"min":1,"max":10},"connect":"lower"}'`

```html
<div data-component="RangeSlider" data-options='{"start":[5],"range":{"min":1,"max":10},"connect":"lower"}'>
	<div data-ref="slider"></div>
	<input type="hidden" data-ref="inputs" name="satisfaction">
</div>
```

## WordPress

From the head of `examples/RangeSlider.php`:

```text
Range slider with an input for every handle. The inputs are what a form sends.

get_template_part('template-parts/range-slider', null, ['name' => 'price']);
```
