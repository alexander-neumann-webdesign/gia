<!-- Built by scripts/docs.mjs from demo/src/components/ImageHolder.mjs and examples/ImageHolder.php. Run `npm run build:docs` instead of editing it. -->

# ImageHolder

An image that moves more slowly than the page. The browser drives the parallax itself where it can, so it never lags behind.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/ImageHolder.html) · Files: [ImageHolder.js](../../examples/ImageHolder.js), [ImageHolder.scss](../../examples/ImageHolder.scss), [ImageHolder.php](../../examples/ImageHolder.php) · [How to use an example](readme.md#use-an-example)

- The parallax runs on a scroll timeline, so the image moves in the same frame as the page even while scripts are busy. Browsers without it use scroll events.
- Without parallax if the visitor prefers reduced motion.

## Markup

```html
<div data-component="ImageHolder" style="aspect-ratio: 3 / 2">
	<img data-ref="img" src="img/art-8.svg" alt="Turned squares in blue and violet" width="1200" height="800" loading="lazy">
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `parallaxSpeed` | number | `0.3` | How strong the effect is. 0 turns it off, and below 0 the image moves the other way. |
| `parallaxDirection` | `"vertical"`, `"horizontal"` | `"vertical"` | Where it moves while the page scrolls. |
| `parallaxCssVar` | boolean | `false` | Only sets --parallax-scroll-progress, for effects of your own in the SCSS. |
| `startFromTop` | boolean | `false` | For images at the top of the page: starts without an offset. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-parallax-speed`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--image-fade` | `0.9s` | Time it takes to fade in once it has loaded. |

## Variants

**Sideways**: `data-options='{"parallaxSpeed":0.5,"parallaxDirection":"horizontal"}'`

**Zoom**: `data-options='{"parallaxCssVar":true}'`

## WordPress

From the head of `examples/ImageHolder.php`:

```text
Image with a parallax effect, which fades in once it has loaded

get_template_part('template-parts/image-holder', null, [
    'image' => 13, // ID of the attachment
    'ratio' => '16 / 9',
]);
```
