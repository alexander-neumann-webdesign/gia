<!-- Built by scripts/docs.mjs from demo/src/components/Tooltip.mjs and examples/Tooltip.php. Run `npm run build:docs` instead of editing it. -->

# Tooltip

A tooltip that stays inside the window: Floating UI moves it to the other side where there is no room.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Tooltip.html) · Files: [Tooltip.js](../../examples/Tooltip.js), [Tooltip.scss](../../examples/Tooltip.scss), [Tooltip.php](../../examples/Tooltip.php) · [How to use an example](readme.md#use-an-example)

**Needs** Floating UI, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<button type="button" class="btn" data-component="Tooltip" data-tooltip="Saves the report as a PDF" data-position="top">
	Export
</button>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="floating-ui-js" data-src="https://cdn.jsdelivr.net/npm/@floating-ui/core@1.6.0"></script>
<script id="floating-ui-dom-js" data-src="https://cdn.jsdelivr.net/npm/@floating-ui/dom@1.6.3"></script>
```

## Options

None.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `data-position` | `"top"`, `"right"`, `"bottom"`, `"left"` | `top` | The side it prefers. |
| `data-tooltip` | string | `Saves the report as a PDF` | What it says. |

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--tooltip-duration` | `0.2s` | Time it takes to appear. |

## WordPress

From the head of `examples/Tooltip.php`:

```text
Button with a tooltip. The two attributes work on every element that can have the focus.

get_template_part('template-parts/tooltip-button', null, [
    'text'    => 'Export',
    'tooltip' => 'Saves the report as a PDF',
]);
```
