<!-- Built by scripts/docs.mjs from demo/src/components/Marquee.mjs and examples/Marquee.php. Run `npm run build:docs` instead of editing it. -->

# Marquee

Items that pass by without end. It can be dragged and thrown, and at a constant speed the browser animates it without any JavaScript.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Marquee.html) · Files: [Marquee.js](../../examples/Marquee.js), [Marquee.scss](../../examples/Marquee.scss), [Marquee.php](../../examples/Marquee.php) · [How to use an example](readme.md#use-an-example)

- JavaScript only takes over while a drag, hover, scroll or mouse movement changes the speed.
- If the visitor prefers reduced motion, it stands still. It can be dragged, and with `reactToScroll` it moves along while the page scrolls.

## Markup

```html
<div data-component="Marquee">
	<div class="marquee-track" data-ref="track">
		<div class="marquee-item">Design</div>
		<div class="marquee-item">Development</div>
		<div class="marquee-item">Motion</div>
		<div class="marquee-item">Branding</div>
		<div class="marquee-item">Strategy</div>
	</div>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `speed` | number (px) | `1` | Distance in a sixtieth of a second, at every refresh rate. |
| `direction` | `"left"`, `"right"` | `"left"` | Where it moves. |
| `pauseOnHover` | boolean | `false` | Slows down to half the speed while the mouse is on it. |
| `reactToMouse` | boolean | `false` | The mouse decides about the speed and the direction: the further from the middle, the faster. |
| `reactToScroll` | boolean | `false` | Speeds up while the page scrolls, and turns around when it scrolls up. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-speed`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--marquee-gap` | `3rem` | Space between the items. |
| `--marquee-fade` | `10%` | How much of each side fades out. |

## Variants

**Images**: `data-options='{"speed":1.5,"direction":"right","pauseOnHover":true}'`, `--marquee-gap: 1rem`

```html
<div data-component="Marquee" data-options='{"speed":1.5,"direction":"right","pauseOnHover":true}'>
	<div class="marquee-track" data-ref="track">
		<div class="marquee-item"><img src="img/art-1.svg" alt="" width="300" height="200"></div>
		<div class="marquee-item"><img src="img/art-2.svg" alt="" width="300" height="200"></div>
		<div class="marquee-item"><img src="img/art-3.svg" alt="" width="300" height="200"></div>
		<div class="marquee-item"><img src="img/art-6.svg" alt="" width="300" height="200"></div>
		<div class="marquee-item"><img src="img/art-5.svg" alt="" width="300" height="200"></div>
		<div class="marquee-item"><img src="img/art-8.svg" alt="" width="300" height="200"></div>
	</div>
</div>
```

**Follows the mouse**: `data-options='{"speed":4,"reactToMouse":true}'`

**Follows the page**: `data-options='{"reactToScroll":true}'`

## WordPress

From the head of `examples/Marquee.php`:

```text
Marquee

get_template_part('template-parts/marquee', null, [
    'items' => ['Design', 'Development', 'Motion'],
]);
```
