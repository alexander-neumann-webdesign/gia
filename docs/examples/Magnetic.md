<!-- Built by scripts/docs.mjs from demo/src/components/Magnetic.mjs and examples/Magnetic.php. Run `npm run build:docs` instead of editing it. -->

# Magnetic

Pulls a button towards the mouse and lets it spring back. The text inside moves a little further than the button.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Magnetic.html) · Files: [Magnetic.js](../../examples/Magnetic.js), [Magnetic.scss](../../examples/Magnetic.scss), [Magnetic.php](../../examples/Magnetic.php) · [How to use an example](readme.md#use-an-example)

- Stays in its place if the visitor prefers reduced motion.

## Markup

```html
<div class="magnetic-wrap" data-component="Magnetic" data-options='{"textStrength":0.25}'>
	<button type="button" class="btn" data-ref="element">
		<!-- Optional: moves further than the button -->
		<span data-ref="text">Start a project</span>
	</button>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `strength` | number | `0.6` | How far the button follows the mouse. 1 stays right under it. |
| `textStrength` | number | `0.075` | How much further the text moves. |
| `lerp` | number | `0.1` | How quickly it gets there. 1 is at once. |
| `spring` | number | `0.1` | How hard it is pulled back when the mouse leaves. |
| `friction` | number | `0.5` | How long it swings: closer to 1 is longer. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-strength`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--magnetic-reach` | `2rem` | How far around the button it already reacts. |

## Variants

**Heavy**: `data-options='{"strength":0.3,"lerp":0.05,"spring":0.03,"friction":0.7}'`

**Wobbly**: `data-options='{"strength":0.9,"textStrength":0.4,"spring":0.12,"friction":0.88}'`

## WordPress

From the head of `examples/Magnetic.php`:

```text
Magnetic button

get_template_part('template-parts/magnetic-button', null, [
    'text' => 'Start a project',
    'url'  => get_permalink($page_id),
]);
```
