<!-- Built by scripts/docs.mjs from demo/src/components/Header.mjs and examples/Header.php. Run `npm run build:docs` instead of editing it. -->

# Header

A site header that gets out of the way while scrolling down and comes back as soon as the visitor scrolls up.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Header.html) · Files: [Header.js](../../examples/Header.js), [Header.scss](../../examples/Header.scss), [Header.php](../../examples/Header.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<header data-component="Header" id="main-header" data-options='{"scrollEvents":true}'>
	<div class="header-inner">
		<a class="logo" href="/">Formwerk</a>
		<nav aria-label="Main">
			<a href="/work">Work</a>
			<a href="/services">Services</a>
			<a href="/contact">Contact</a>
		</nav>
	</div>
</header>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `scrollEvents` | boolean | `false` | Follows the scroll position. Everything below needs it. |
| `hideOnScroll` | boolean | `true` | Hides the header while scrolling down. |
| `hideThreshold` | number (px) | `50` | How far the page has to be scrolled before the header may hide. |
| `showAtBottom` | boolean | `false` | Shows the header again at the very end of the page. |
| `scrubTransition` | boolean | `false` | Sets --header-progress from 0 to 1, so the styles follow the scroll position. |
| `scrollThreshold` | number (px) | `50` | The distance over which --header-progress runs from 0 to 1. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-scroll-events`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--header-padding` | `1.75rem` | Height at the top of the page. |
| `--header-padding-scrolled` | `0.75rem` | Height once the page is scrolled. |

## Variants

**Always visible**: `data-options='{"scrollEvents":true,"hideOnScroll":false}'`

**Scrubbed**: `data-options='{"scrollEvents":true,"hideOnScroll":false,"scrubTransition":true,"scrollThreshold":200}'`

## WordPress

From the head of `examples/Header.php`:

```text
Header that hides while scrolling down and comes back while scrolling up

get_template_part('template-parts/header-bar');
```
