<!-- Built by scripts/docs.mjs from demo/src/components/SplitText.mjs and examples/SplitText.php. Run `npm run build:docs` instead of editing it. -->

# SplitText

Splits a text into lines, words or characters that can be animated one by one. Bold words, links and emoji survive it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/SplitText.html) · Files: [SplitText.js](../../examples/SplitText.js), [SplitText.scss](../../examples/SplitText.scss), [SplitText.php](../../examples/SplitText.php) · [How to use an example](readme.md#use-an-example)

- Screen readers get the text in one piece, with its links.
- Leaves the text in one piece for everyone if the visitor prefers reduced motion.

## Markup

```html
<h2 data-component="SplitText">Good design is <em>quiet</em>. It answers at once and leaves the attention to what matters</h2>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `split` | `["lines"]`, `["words"]`, `["words","chars"]`, `["lines","words","chars"]` | `["words"]` | The pieces that get an element and a number. |
| `wrapLines` | boolean | `false` | Puts every line into an element of its own. Needs lines. |
| `once` | boolean | `true` | Stays visible. Otherwise it starts again every time it scrolls into view. |
| `threshold` | number | `0.1` | How much has to be visible: 1 is all of it. |
| `rootMargin` | string | `"0px"` | Makes the window larger or smaller, e.g. 0px 0px -200px for a later start. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-wrap-lines`. Lists only work as JSON.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--split-distance` | `0.6em` | How far the pieces move. |
| `--split-duration` | `0.6s` | Time each piece takes. |
| `--split-stagger` | `0.04s` | Pause between two pieces. |

## Variants

**Characters**: `data-options='{"split":["words","chars"]}'`, `--split-stagger: 0.02s`

**Lines**: `data-options='{"split":["lines"],"wrapLines":true}'`, `--split-distance: 1.2em`

## WordPress

From the head of `examples/SplitText.php`:

```text
Heading whose words appear one after the other. Tags such as <strong> are kept.

get_template_part('template-parts/split-heading', null, [
    'text' => 'Good design is <em>quiet</em>',
]);
```
