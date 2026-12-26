<!-- Built by scripts/docs.mjs from demo/src/components/CustomCursor.mjs and examples/CustomCursor.php. Run `npm run build:docs` instead of editing it. -->

# CustomCursor

Replaces the mouse cursor with one that shows text, images or icons, and that snaps to buttons.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/CustomCursor.html) · Files: [CustomCursor.js](../../examples/CustomCursor.js), [CustomCursor.scss](../../examples/CustomCursor.scss), [CustomCursor.php](../../examples/CustomCursor.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<div class="cards">
	<article data-cursor-text="Read more">Text</article>
	<article data-cursor-img="img/art-1.svg">Image</article>
	<article data-cursor-icon="icon-play">Icon</article>
	<article><button type="button" class="btn" data-magnetic>Magnetic</button></article>
	<article data-cursor-stick>Stick</article>
</div>

<!-- Once per page, outside of the content -->
<div class="custom-cursor" data-component="CustomCursor" data-cursor-state="default" aria-hidden="true">
	<div class="custom-cursor__dot" data-ref="dot">
		<span class="custom-cursor__text" data-ref="text"></span>
		<div class="custom-cursor__media-box" data-ref="mediaBox"></div>
		<div class="custom-cursor__icon" data-ref="icon"></div>
	</div>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `friction` | number | `0.8` | How directly the cursor follows the mouse. 1 is without any delay. |
| `magneticStrength` | number | `0.3` | How far data-magnetic elements move towards the mouse. |
| `magneticPadding` | number (px) | `40` | Distance at which they start to be attracted. |
| `skewing` | number | `3` | How much the dot stretches in the direction it moves. |
| `skewingText` | number | `0` | The same while it shows a text, which gets hard to read. |
| `skewingIcon` | number | `0` | The same while it shows an icon. |
| `skewingMedia` | number | `0` | The same while it shows an image or a video. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-friction`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--cursor-size` | `18px` | Size of the dot. |
| `--cursor-size-active` | `96px` | Size while it shows something. |

## Variants

**Slow and elastic**: `data-options='{"friction":0.15,"magneticStrength":0.6,"skewing":8}'`

## WordPress

From the head of `examples/CustomCursor.php`:

```text
Custom cursor. Once per page, e.g. in footer.php outside of the content.

What it shows depends on attributes of the element below it:
data-cursor-text="Read more"   a text
data-cursor-img="image.jpg"    an image, data-cursor-video="video.mp4" a video
data-cursor-icon="icon-play"   a symbol of the SVG sprite on the page
data-magnetic                  the cursor takes the shape of the element and pulls it along
data-cursor-stick              the cursor sticks to the middle of the element
```
