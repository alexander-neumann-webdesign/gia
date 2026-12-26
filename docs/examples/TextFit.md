<!-- Built by scripts/docs.mjs from demo/src/components/TextFit.mjs and examples/TextFit.php. Run `npm run build:docs` instead of editing it. -->

# TextFit

Makes a text exactly as wide as the element around it, at every size of the window.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/TextFit.html) · Files: [TextFit.js](../../examples/TextFit.js), [TextFit.scss](../../examples/TextFit.scss), [TextFit.php](../../examples/TextFit.php) · [How to use an example](readme.md#use-an-example)

**Needs** fitty, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<div class="text-fit">
	<h2 data-component="TextFit" data-options='{"multiLine":false}'>Made to fit</h2>
</div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="fitty-js" data-src="https://unpkg.com/fitty@2.4.2/dist/fitty.min.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `minSize` | number (px) | `16` | It never gets smaller. |
| `maxSize` | number (px) | `512` | It never gets larger. |
| `multiLine` | boolean | `true` | Lets the text wrap once it has reached minSize. Off keeps it in one line. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-min-size`.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| the text | string | `Made to fit` | Try a longer one. |

## WordPress

From the head of `examples/TextFit.php`:

```text
Text that is always as wide as the element around it

get_template_part('template-parts/text-fit', null, ['text' => 'Made to fit']);
```
