<!-- Built by scripts/docs.mjs from demo/src/components/ClipboardCopy.mjs and examples/ClipboardCopy.php. Run `npm run build:docs` instead of editing it. -->

# ClipboardCopy

A button that copies a text and says so. It keeps its width while the label changes.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/ClipboardCopy.html) · Files: [ClipboardCopy.js](../../examples/ClipboardCopy.js), [ClipboardCopy.scss](../../examples/ClipboardCopy.scss), [ClipboardCopy.php](../../examples/ClipboardCopy.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<button type="button" data-component="ClipboardCopy" data-copy-text="SAVE20">
	<span class="stack-children">
		<!-- The two texts the label changes between. They keep the button as wide as the longer one. -->
		<span class="sizer" aria-hidden="true">SAVE20</span>
		<span class="sizer" aria-hidden="true">Copied!</span>
		<span data-ref="buttonText">SAVE20</span>
	</span>
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<rect x="9" y="9" width="13" height="13" rx="2" class="copy-icon"/>
		<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" class="copy-icon"/>
		<path d="M20 6L9 17l-5-5" class="check-icon"/>
	</svg>
</button>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `successText` | string | `"Copied!"` | Replaces the label for a moment. Empty leaves it as it is. |
| `successDuration` | number (ms) | `2000` | How long that lasts. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-success-text`.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `data-copy-text` | string | `SAVE20` | What is copied. |

## WordPress

From the head of `examples/ClipboardCopy.php`:

```text
Button that copies a text, e.g. a voucher code

get_template_part('template-parts/clipboard-copy', null, ['text' => 'SAVE20']);
```
