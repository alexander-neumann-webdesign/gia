# Observers

Components can watch visibility, sizes, scrolling and media queries. All components share one observer per kind, so hundreds of them cost little, and each one stops with its component. Nano doesn't have them.

| Method | The callback gets | Called right after subscribing |
| --- | --- | --- |
| `this.observeIntersection(element, callback, options)` | `([entry])`, an `IntersectionObserverEntry` | Yes, in one of the next frames |
| `this.observeResize(element, callback)` | `([entry])`, a `ResizeObserverEntry` | Yes, in one of the next frames |
| `this.observeMediaQuery(query, callback)` | `(matches, mediaQueryList)` | Yes, before the method returns |
| `this.observeScroll(callback)` | `({ scroll, velocity })` | No |
| `this.observeWindowResize(callback)` | `({ width, height })` | No |

```javascript
class Hero extends Component {
	mount() {
		this.observeIntersection(this.element, this.handleVisibility, { threshold: 0.5 });
		this.observeResize(this.element, this.handleSize);
		this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);
		this.observeScroll(this.handleScroll);
	}

	handleVisibility([entry]) {
		this.setState({ isVisible: entry.isIntersecting });
	}

	handleSize([entry]) {
		this.setState({ isNarrow: entry.contentRect.width < 600 });
	}

	handleReducedMotion(matches) {
		this.isStill = matches;
	}

	handleScroll({ scroll }) {
		if (!this.isStill) this.element.style.setProperty("--offset", `${scroll * 0.5}px`);
	}
}
```

> [!IMPORTANT]
> The array and the objects with the scroll position and the window size are used again for the next call. Read what you need right away, as above, and don't keep them.

`observeIntersection()` and `observeResize()` ignore a missing element, like `listen()`. An optional ref needs no `if`.

## Visibility

`options` are those of `IntersectionObserver`: `threshold`, `rootMargin`, `scrollMargin` and `root`. With `once: true`, observing ends as soon as the element is visible:

```javascript
this.observeIntersection(this.element, ([entry]) => {
	if (entry.isIntersecting) this.addClass("is-revealed");
}, { once: true, threshold: 0.2 });
```

The check is still necessary: the first call may say that the element isn't visible.

## Scrolling

`scroll` is the position of the window in pixels. `velocity` is `0` unless the page uses [Lenis](integrations.md#lenis).

The callback runs for every scroll event. Don't read sizes in it: that makes the browser calculate the layout again. Measure in `observeResize()` and `observeWindowResize()`, and keep the numbers.

`observeScroll()` isn't called until the visitor scrolls. If the page can load in the middle, start with `window.scrollY`.

## Stop earlier

There is an `unobserve…()` for each, with the same element and callback: `this.unobserveResize(element, this.handleSize)`. For intersections, sizes and media queries, the callback can be left out to remove all of this component. `observeMediaQuery()` also returns a function that stops it.
