<!-- Built by scripts/docs.mjs from demo/src/components/Reveal.mjs and examples/Reveal.php. Run `npm run build:docs` instead of editing it. -->

# Reveal

Tells the styles when an element scrolls into view. Hundreds of them share one observer.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Reveal.html) · Files: [Reveal.js](../../examples/Reveal.js), [Reveal.scss](../../examples/Reveal.scss), [Reveal.php](../../examples/Reveal.php) · [How to use an example](readme.md#use-an-example)

- Everything is revealed from the start if the visitor prefers reduced motion.

## Markup

```html
<div class="cards" data-component="Reveal">
	<article class="reveal-item" style="--i: 0">
		<h3>Design</h3>
		<p>Interfaces and systems</p>
	</article>
	<article class="reveal-item" style="--i: 1">
		<h3>Development</h3>
		<p>WordPress and beyond</p>
	</article>
	<!-- … -->
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `threshold` | number | `0.15` | How much of the element has to be visible: 1 is all of it. |
| `once` | boolean | `true` | Stays visible. Otherwise it starts again every time. |
| `rootMargin` | string | `"0px"` | Makes the window larger or smaller, e.g. 0px 0px -200px for a later start. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-threshold`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--reveal-distance` | `30px` | How far the items move. |
| `--reveal-duration` | `0.8s` | Time each of them takes. |
| `--reveal-stagger` | `0.12s` | Pause between two items. |

## Variants

**Every time**: `data-options='{"threshold":0.4,"once":false}'`

## WordPress

From the head of `examples/Reveal.php`:

```text
Elements that appear one after the other when they scroll into view

get_template_part('template-parts/reveal-cards', null, [
    'items' => [
        ['title' => 'Design', 'text' => 'Interfaces and systems'],
    ],
]);

So that nothing stays hidden without JavaScript, put this into the <head>:
<noscript><style>.reveal-item { opacity: 1 !important; transform: none !important; }</style></noscript>
```
