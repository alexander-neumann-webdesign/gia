<!-- Built by scripts/docs.mjs from demo/src/components/ImageComparison.mjs and examples/ImageComparison.php. Run `npm run build:docs` instead of editing it. -->

# ImageComparison

Two images on top of each other and a handle between them. Underneath is a range input, so it works with the keyboard too.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/ImageComparison.html) · Files: [ImageComparison.js](../../examples/ImageComparison.js), [ImageComparison.scss](../../examples/ImageComparison.scss), [ImageComparison.php](../../examples/ImageComparison.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<div class="image-comparison" data-component="ImageComparison">
	<div class="image-comparison__before"><img src="img/website-wireframe.svg" alt="Wireframe of a website" width="1200" height="800"></div>
	<div class="image-comparison__after"><img src="img/website-design.svg" alt="The finished design of the same page" width="1200" height="800"></div>
	<input type="range" class="image-comparison__slider" data-ref="slider" min="0" max="100" step="any" value="50" aria-label="Move to compare the images">
	<div class="image-comparison__handle" aria-hidden="true">
		<div class="image-comparison__handle-button">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"/></svg>
		</div>
	</div>
</div>
```

## Options

None.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `value` | number (%) | `50` | Where the handle is at the beginning. |

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--handle-size` | `44px` | Size of the handle. |
| `--handle-line` | `2px` | Width of the line. |

## WordPress

From the head of `examples/ImageComparison.php`:

```text
Comparison of two images of the same size

get_template_part('template-parts/image-comparison', null, [
    'before' => 13, // IDs of the attachments
    'after'  => 14,
]);
```
