<!-- Built by scripts/docs.mjs from demo/src/components/ScrollEffect.mjs and examples/ScrollEffect.php. Run `npm run build:docs` instead of editing it. -->

# ScrollEffect

Writes the scroll position of an element into a CSS variable, from 0 to 1. The effect itself is a line of SCSS.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/ScrollEffect.html) · Files: [ScrollEffect.js](../../examples/ScrollEffect.js), [ScrollEffect.scss](../../examples/ScrollEffect.scss), [ScrollEffect.php](../../examples/ScrollEffect.php) · [How to use an example](readme.md#use-an-example)

- Set `reducedMotionProgress`, e.g. to `0.5`, to hold the progress there if the visitor prefers reduced motion.

## Markup

```html
<div class="scroll-columns" data-component="ScrollEffect" data-options='{"reducedMotionProgress":0.5}'>
	<img src="img/art-1.svg" alt="" width="1200" height="800">
	<img src="img/art-3.svg" alt="" width="1200" height="800">
	<img src="img/art-2.svg" alt="" width="1200" height="800">
	<!-- … -->
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `startFromTop` | boolean | `false` | Starts at 0 when the element reaches the top of the window, not when it enters at the bottom. |
| `reducedMotionProgress` | number or `null` | `null` | Where it stays for visitors who prefer less motion, e.g. 0.5. null keeps it running, for progress bars. |
| `cssVar` | string | `"--scroll-progress"` | The name of the variable. The SCSS has to use the same one. |
| `threshold` | number | `0.15` | How much has to be visible for data-is-inview, for effects that only start once. |
| `rootMargin` | string | `"0px"` | Makes the window larger or smaller for data-is-inview. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-start-from-top`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--columns-shift` | `160px` | How far the columns move apart. |

## Variants

**Sideways**: `data-options='{"reducedMotionProgress":0.5}'`

```html
<div class="scroll-crossing" data-component="ScrollEffect" data-options='{"reducedMotionProgress":0.5}'>
	<strong>Moves with the page</strong>
</div>
```

**Stack**: `data-options='{"startFromTop":true,"reducedMotionProgress":0}'`

```html
<div class="scroll-stack" data-component="ScrollEffect" data-options='{"startFromTop":true,"reducedMotionProgress":0}'>
	<h2>Discover</h2>
	<p>What the site has to do, and for whom</p>
</div>
<div class="scroll-stack" data-component="ScrollEffect" data-options='{"startFromTop":true,"reducedMotionProgress":0}'>
	<h2>Design</h2>
	<p>One system instead of thirty layouts</p>
</div>
<div class="scroll-stack" data-component="ScrollEffect" data-options='{"startFromTop":true,"reducedMotionProgress":0}'>
	<h2>Build</h2>
	<p>Fast, accessible, easy to maintain</p>
</div>
```

## WordPress

From the head of `examples/ScrollEffect.php`:

```text
Columns that move at a different speed while the page scrolls

get_template_part('template-parts/scroll-columns', null, [
    'images' => [13, 14, 15], // IDs of the attachments
]);
```
