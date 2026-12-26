<!-- Built by scripts/docs.mjs from demo/src/components/Slider.mjs and examples/Slider.php. Run `npm run build:docs` instead of editing it. -->

# Slider

A slider that can be swiped, dragged and moved with a trackpad, with dots, buttons and two effects.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Slider.html) · Files: [Slider.js](../../examples/Slider.js), [Slider.scss](../../examples/Slider.scss), [Slider.php](../../examples/Slider.php) · [How to use an example](readme.md#use-an-example)

**Needs** Embla Carousel, which is loaded on demand. Put the [tags of the library](#library) on the page.

- The buttons and dots change the slide without an animation if the visitor prefers reduced motion, and `tween` and `parallax` don't move anything. Swiping and dragging still work.

## Markup

```html
<div class="slider-wrapper" data-component="Slider">
	<div class="embla" data-ref="viewport">
		<div class="embla__container" data-ref="container">
			<div class="embla__slide" data-ref="slide">
				<figure><img src="img/art-1.svg" alt="" width="1200" height="800"></figure>
			</div>
			<div class="embla__slide" data-ref="slide">
				<figure><img src="img/art-3.svg" alt="" width="1200" height="800"></figure>
			</div>
			<!-- … -->
		</div>
	</div>
	<div class="slider-controls">
		<button type="button" class="slider-btn" data-ref="prevBtn" aria-label="Previous slide">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
		</button>
		<div class="embla__dots" data-ref="dotsContainer"></div>
		<button type="button" class="slider-btn" data-ref="nextBtn" aria-label="Next slide">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
		</button>
	</div>
</div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="vendor/embla/embla-carousel.umd-js" data-src="https://unpkg.com/embla-carousel@8.6.0/embla-carousel.umd.js"></script>
<script id="vendor/embla/embla-carousel-wheel-gestures.anweb.umd-js" data-src="https://unpkg.com/embla-carousel-wheel-gestures@8.1.0/dist/embla-carousel-wheel-gestures.umd.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `loop` | boolean | `true` | The first slide follows the last one. |
| `align` | `"start"`, `"center"`, `"end"` | `"center"` | Where the selected slide stops. |
| `skipSnaps` | boolean | `true` | A strong swipe may pass several slides. |
| `tween` | boolean | `false` | Slides fade and shrink the further they are from the middle. |
| `parallax` | boolean | `false` | The images move more slowly than their slides. |
| `wheelGestures` | boolean | `true` | Also moves with a trackpad or a horizontal wheel. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-loop`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--slide-size` | `62%` | Width of a slide. 100 % shows one at a time. |
| `--slide-gap` | `1rem` | Space between the slides. |

## Variants

**Tween**: `data-options='{"tween":true}'`

**Parallax**: `data-options='{"parallax":true}'`, `--slide-size: 86%`

**Three in a row**: `data-options='{"loop":false,"align":"start"}'`, `--slide-size: 33%`

## WordPress

From the head of `examples/Slider.php`:

```text
Slider for images

get_template_part('template-parts/slider', null, [
    'images' => [13, 14, 15], // IDs of the attachments
]);
```
