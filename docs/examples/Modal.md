<!-- Built by scripts/docs.mjs from demo/src/components/Modal.mjs and examples/Modal.php. Run `npm run build:docs` instead of editing it. -->

# Modal

A native dialog that fades in and out, with a link of its own: the ID in the URL opens it, and the back button closes it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Modal.html) · Files: [Modal.js](../../examples/Modal.js), [Modal.scss](../../examples/Modal.scss), [Modal.php](../../examples/Modal.php) · [How to use an example](readme.md#use-an-example)

- Open or close it from JavaScript with its state: `gia.getComponentFromElement("my-modal").setState({ isOpen: true })`.
- Only fades if the visitor prefers reduced motion.
- `BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.

## Markup

```html
<!-- Triggers can be anywhere on the page -->
<button type="button" class="btn" data-modal-target="my-modal" aria-expanded="false" aria-controls="my-modal">Delete project</button>

<dialog data-component="Modal" id="my-modal" aria-labelledby="modal-title">
	<button type="button" class="modal-close" data-ref="closeButton" aria-label="Close">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
	</button>
	<h2 id="modal-title">Delete this project?</h2>
	<p>All pages, images and statistics go with it. You can bring it back within 30 days.</p>
	<!-- Every element with this ref closes it -->
	<button type="button" class="btn" data-ref="closeButton">Keep it</button>
</dialog>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `closeOnOutsideClick` | boolean | `true` | A click next to the dialog closes it. |
| `closeOnEscape` | boolean | `true` | The Escape key closes it. |
| `trapBackButton` | boolean | `true` | The browser's back button closes the dialog instead of leaving the page. |
| `preventScroll` | boolean | `true` | The page behind it doesn't scroll. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-close-on-outside-click`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--modal-width` | `28rem` | It is never wider than the screen. |
| `--modal-duration` | `0.4s` | Time it takes to appear and disappear. |
| `--modal-shift` | `12px` | How far it moves while it fades. |

## Variants

**Has to be answered**: `data-options='{"closeOnOutsideClick":false,"closeOnEscape":false}'`

## WordPress

From the head of `examples/Modal.php`:

```text
Modal with the button that opens it. More buttons with the same data-modal-target can be anywhere.

get_template_part('template-parts/modal', null, [
    'id'      => 'delete-project',
    'button'  => 'Delete project',
    'title'   => 'Delete this project?',
    'content' => '<p>…</p>',
]);
```
