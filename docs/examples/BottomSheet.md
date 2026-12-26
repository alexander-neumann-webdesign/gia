<!-- Built by scripts/docs.mjs from demo/src/components/BottomSheet.mjs and examples/BottomSheet.php. Run `npm run build:docs` instead of editing it. -->

# BottomSheet

A sheet that comes up from the bottom edge and can be dragged, thrown and caught halfway, like in a native app.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/BottomSheet.html) · Files: [BottomSheet.js](../../examples/BottomSheet.js), [BottomSheet.scss](../../examples/BottomSheet.scss), [BottomSheet.php](../../examples/BottomSheet.php) · [How to use an example](readme.md#use-an-example)

- Open or close it from JavaScript with its state: `gia.getComponentFromElement("my-sheet").setState({ isOpen: true })`.
- Fades instead of sliding if the visitor prefers reduced motion, and the page behind it isn't scaled.
- `BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.

## Markup

```html
<!-- For scaleBackground: everything that moves back while the sheet is open -->
<div data-bottom-sheet-wrapper>
	<button type="button" class="btn" data-bottom-sheet-target="my-sheet" aria-expanded="false" aria-controls="my-sheet">Show members</button>
</div>

<div class="bottom-sheet" data-component="BottomSheet" id="my-sheet" data-options='{"scaleBackground":true}' role="dialog" aria-modal="true" aria-labelledby="sheet-title">
	<div data-ref="overlay" aria-hidden="true"></div>
	<div data-ref="drawer" tabindex="-1">
		<div data-ref="handle" aria-hidden="true"></div>
		<div data-ref="scrollable">
			<h2 id="sheet-title">Team members</h2>
			<ul>
				<li><strong>Ada Berger</strong> <span>Admin</span></li>
				<li><strong>Ben Hofer</strong> <span>Editor</span></li>
				<li><strong>Clara Winter</strong> <span>Editor</span></li>
				<!-- … -->
			</ul>
			<button type="button" class="btn" data-ref="closeBtn">Close</button>
		</div>
	</div>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `scaleBackground` | boolean | `false` | Moves the page back while the sheet is open. Needs an element with data-bottom-sheet-wrapper. |
| `closeThreshold` | number | `0.25` | How much of its height the sheet has to be dragged down to close. |
| `velocityThreshold` | number (px/ms) | `0.4` | Faster than that, and it closes no matter how far it was dragged. |
| `dampTop` | number | `0.15` | How far it follows when dragged up beyond its end. 0 doesn't move at all. |
| `closeOnOutsideClick` | boolean | `true` | A click on the page behind it closes the sheet. |
| `closeOnEscape` | boolean | `true` | The Escape key closes it. |
| `preventScroll` | boolean | `true` | The page behind it doesn't scroll. |
| `trapBackButton` | boolean | `true` | The browser's back button closes the sheet instead of leaving the page. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-scale-background`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--bs-scale` | `0.95` | Size of the page behind the sheet. |
| `--bs-radius` | `12px` | Its corners. |
| `--bs-offset` | `14px` | How far it moves down. |
| `--bs-opacity` | `0.4` | How dark it gets. |

## Variants

**Overlay only**

## WordPress

From the head of `examples/BottomSheet.php`:

```text
Bottom sheet with the button that opens it

get_template_part('template-parts/bottom-sheet', null, [
    'id'      => 'team',
    'button'  => 'Show members',
    'title'   => 'Team members',
    'content' => '<p>…</p>',
]);

For scaleBackground, wrap the rest of the page in <div data-bottom-sheet-wrapper> and leave the
sheet itself outside.
```
