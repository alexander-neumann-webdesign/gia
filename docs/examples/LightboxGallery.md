<!-- Built by scripts/docs.mjs from demo/src/components/LightboxGallery.mjs and examples/LightboxGallery.php. Run `npm run build:docs` instead of editing it. -->

# LightboxGallery

Opens the images of a gallery in PhotoSwipe, growing out of their thumbnails. Pinch, swipe and keyboard work, and so does the back button. PhotoSwipe is only loaded once a visitor gets to the gallery with the mouse, a finger or the keyboard.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/LightboxGallery.html) · Files: [LightboxGallery.js](../../examples/LightboxGallery.js), [LightboxGallery.scss](../../examples/LightboxGallery.scss), [LightboxGallery.php](../../examples/LightboxGallery.php) · [How to use an example](readme.md#use-an-example)

**Needs** PhotoSwipe, which is loaded on demand. Put the [tags of the library](#library) on the page.

- `BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.

## Markup

```html
<div data-component="LightboxGallery">
	<a href="img/art-1.svg" data-lightbox data-cropped="true" data-pswp-width="1200" data-pswp-height="800">
		<img src="img/art-1.svg" alt="Open rings in white and pink on blue" width="1200" height="800" loading="lazy">
	</a>
	<a href="img/art-2.svg" data-lightbox data-cropped="true" data-pswp-width="1200" data-pswp-height="800">
		<img src="img/art-2.svg" alt="Blue bars like an equaliser" width="1200" height="800" loading="lazy">
	</a>
	<!-- … -->
</div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<link id="photoswipe-css" rel="stylesheet" data-href="https://unpkg.com/photoswipe@5.4.3/dist/photoswipe.css">
<script id="photoswipe-js" data-src="https://unpkg.com/photoswipe@5.4.3/dist/umd/photoswipe.umd.min.js"></script>
<script id="photoswipe-lightbox-js" data-src="https://unpkg.com/photoswipe@5.4.3/dist/umd/photoswipe-lightbox.umd.min.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `showHideAnimationType` | `"zoom"`, `"fade"`, `"none"` | `"zoom"` | How an image opens and closes. |
| `showAnimationDuration` | number (ms) | `360` | Time it takes to open. |
| `hideAnimationDuration` | number (ms) | `300` | Time it takes to close. |
| `bgOpacity` | number | `0.96` | How much of the page shines through: 1 is nothing. |
| `padding` | object | `{"top":48,"bottom":48,"left":12,"right":12}` | Space around the image in pixels. |
| `easing` | string | `"var(--ease-in-out, ease-in-out)"` | The curve of the animation. A custom property works as well. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-show-hide-animation-type`. Lists only work as JSON.

Also arrowPrevSVG, arrowNextSVG, closeSVG and zoomSVG for icons of your own, and every other option of PhotoSwipe.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--gallery-item` | `160px` | The least width of a thumbnail. |
| `--gallery-gap` | `0.75rem` | Space between them. |

## Variants

**Fade**: `data-options='{"showHideAnimationType":"fade","bgOpacity":0.8}'`

## WordPress

From the head of `examples/LightboxGallery.php`:

```text
Gallery that opens its images in a lightbox. Without JavaScript, the links open the image files.

get_template_part('template-parts/lightbox-gallery', null, [
    'images' => [13, 14, 15], // IDs of the attachments
]);
```
