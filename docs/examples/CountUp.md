<!-- Built by scripts/docs.mjs from demo/src/components/CountUp.mjs and examples/CountUp.php. Run `npm run build:docs` instead of editing it. -->

# CountUp

Counts up to a number as soon as it can be seen. It reads the number, its unit and its format from the text.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/CountUp.html) · Files: [CountUp.js](../../examples/CountUp.js), [CountUp.scss](../../examples/CountUp.scss), [CountUp.php](../../examples/CountUp.php) · [How to use an example](readme.md#use-an-example)

**Needs** NumberFlow for the option `rolling`, which is loaded on demand. Put the [tags of the library](#library) on the page.

- Reads and writes other number formats such as `1.234,56` with the options `separator` and `decimal`.
- With `rolling`, [NumberFlow](https://number-flow.barvian.me/vanilla) rolls every digit to its place. It writes numbers like English, German, French or Swiss German. With any other `separator` and `decimal`, or if the library can't be loaded, the number counts.
- Shows the final number from the start if the visitor prefers reduced motion.

## Markup

```html
<p class="stat">
	<strong data-component="CountUp">11,500+</strong>
	requests per second
</p>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="number-flow-js" type="module" data-src="https://cdn.jsdelivr.net/npm/number-flow@0.6.2/+esm"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `duration` | number (ms) | `2000` | Time from the first to the last number. |
| `start` | number | `0` | Where it begins. |
| `end` | number or `null` | `null` | Where it stops. Without it, the number in the text. |
| `decimals` | number | `0` | Digits after the decimal point. More if the text has more. |
| `easing` | boolean | `true` | Slows down towards the end. |
| `useGrouping` | boolean | `true` | Separates the thousands. |
| `separator` | string | `","` | What it separates them with. |
| `decimal` | string | `"."` | The decimal point. |
| `prefix` | string | `""` | In front of the number, if the text doesn't have it. |
| `suffix` | string | `""` | Behind the number, if the text doesn't have it. |
| `threshold` | number | `0.1` | How much of it has to be visible: 1 is all of it. |
| `rolling` | boolean | `false` | Rolls the digits like an odometer instead of counting. Needs NumberFlow. |
| `startOnMount` | boolean | `false` | Doesn't wait until it is visible. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-duration`.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| the text | string | `11,500+` | What the visitor reads without JavaScript. |

## Variants

**1.250,75 €**: `data-options='{"separator":".","decimal":","}'`, the text is `1.250,75 €`

**From the options**: `data-options='{"start":100,"end":250.5,"decimals":2,"prefix":"$"}'`, the text is `$250.50`

**Rolling digits**: `data-options='{"rolling":true}'`

## WordPress

From the head of `examples/CountUp.php`:

```text
Number that counts up. The component reads it, with everything in front and behind it, from the text.

get_template_part('template-parts/count-up', null, [
    'text'  => '11,500+',
    'label' => 'requests per second',
]);
```
