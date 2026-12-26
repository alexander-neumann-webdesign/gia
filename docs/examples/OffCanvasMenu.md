<!-- Built by scripts/docs.mjs from demo/src/components/OffCanvasMenu.mjs and examples/OffCanvasMenu.php. Run `npm run build:docs` instead of editing it. -->

# OffCanvasMenu

A menu that slides in from the side. Until it is closed, neither the mouse nor the keyboard reaches the page behind it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/OffCanvasMenu.html) · Files: [OffCanvasMenu.js](../../examples/OffCanvasMenu.js), [OffCanvasMenu.scss](../../examples/OffCanvasMenu.scss), [OffCanvasMenu.php](../../examples/OffCanvasMenu.php) · [How to use an example](readme.md#use-an-example)

- Open or close it from JavaScript with its state: `gia.getComponentFromElement("main-menu").setState({ isOpen: true })`.
- Fades instead of sliding if the visitor prefers reduced motion.
- `BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be open on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.

## Markup

```html
<header class="site-header">
	<button type="button" data-offcanvas-target="main-menu" aria-label="Open menu" aria-expanded="false" aria-controls="main-menu">
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
	</button>
</header>

<!-- Outside of <main>: the main content becomes inert while the menu is open -->
<div data-component="OffCanvasMenu" id="main-menu" role="dialog" aria-modal="true" aria-label="Main navigation" aria-hidden="true">
	<div class="offcanvas-content">
		<button type="button" data-ref="closeButtons" aria-label="Close menu">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
		</button>
		<nav>
			<ul>
				<li><a href="/work">Work</a></li>
				<li><a href="/services">Services</a></li>
				<li><a href="/journal">Journal</a></li>
				<li><a href="/contact">Contact</a></li>
			</ul>
		</nav>
	</div>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `closeOnOutsideClick` | boolean | `true` | A click next to the menu closes it. |
| `closeOnEscape` | boolean | `true` | The Escape key closes it. |
| `trapBackButton` | boolean | `true` | The browser's back button closes the menu instead of leaving the page. |
| `preventScroll` | boolean | `true` | Stops Lenis, if the page uses it, while the menu is open. |
| `mainContentSelector` | string | `"main"` | What becomes inert while the menu is open. |
| `skipSwupAnimation` | boolean | `false` | Skips the page transition of Swup for links in the menu. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-close-on-outside-click`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--off-canvas-width` | `340px` | Width of the menu. It never covers the whole screen. |
| `--off-canvas-duration` | `0.4s` | Time it takes to slide in. |

## WordPress

From the head of `examples/OffCanvasMenu.php`:

```text
Off-canvas menu with the button that opens it

Put it outside of <main>: the main content becomes inert while the menu is open.

get_template_part('template-parts/off-canvas-menu', null, ['id' => 'main-menu']);
```
