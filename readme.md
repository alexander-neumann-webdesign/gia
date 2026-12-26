# Gia

A performance-first, ultra-lightweight JavaScript framework (~6.0KB to ~10.4KB gzipped) for creating **Islands of Interactivity** on server-rendered (WordPress, Django, Rails, Laravel, Astro) or static websites. It provides the clean lifecycle, state management, and declarative event binding of modern SPA frameworks without the heavy bundle size or Virtual DOM overhead.

[![license](https://img.shields.io/github/license/alexander-neumann-webdesign/gia.svg?style=flat-square)](LICENSE)
[![bundle size](<https://img.shields.io/badge/bundle%20size-(6.0kb_to_10.4kb_gzipped)-blue?style=flat-square>)](dist/gia.full.umd.js)

_Note: This is an optimized fork of the original Gia framework. It contains numerous performance enhancements, custom examples, and robust memory management._

---

### Why Gia?

1. **Ultra-Lightweight & Fast**: Practically invisible on the network. Built on native Web APIs (`AbortSignal`, `IntersectionObserver`, `MutationObserver`) and optimized to minimize memory allocations.
2. **Solves "Vanilla JS Spaghetti"**: Traditional multi-page sites struggle with messy event listeners and memory leaks. Gia's strict lifecycle (`mount`, `require`, `unmount`) ensures automatic cleanup when elements leave the DOM.
3. **Zero-GC Hot Paths**: Hand-optimized to avoid garbage collection spikes and layout thrashing. Perfect for high-frequency events (scrolling, resizing, drag-and-drop, and interactive canvases).
4. **Built-in DX Features**: Comes with pre-indexed references (`data-ref`), declarative event mapping (`data-action`), unified observers, and asynchronous script/style loading out-of-the-box.

---

## Table of Contents

- [Installation & Build Variants](#installation--build-variants)
- [Quick Start](#quick-start)
- [Component Lifecycle](#component-lifecycle)
- [Core Concepts](#core-concepts)
    - [The Ref System (`this.ref`)](#the-ref-system-thisref)
    - [State & Reactivity (`this.setState`)](#state--reactivity-thissetstate)
    - [AbortSignal & Auto-Cleanup (`this.signal`)](#abortsignal--auto-cleanup-thissignal)
    - [Centralized Observers](#centralized-observers)
    - [DOM Scheduling (Measure & Mutate)](#dom-scheduling-measure--mutate)
    - [On-Demand Dependencies (`require`)](#on-demand-dependencies-require)
    - [Global Eventbus & Component Pub/Sub](#global-eventbus--component-pubsub)
- [Mounting Ergonomics & Registry](#mounting-ergonomics--registry)
    - [Zero-Boilerplate Auto-Discovery (`loadComponents`)](#zero-boilerplate-auto-discovery-loadcomponents)
    - [Named Component Registration (`register`)](#named-component-registration-register)
    - [Component Mounting Priority](#component-mounting-priority)
    - [Lazy Hydration Strategies (`data-mount`)](#lazy-hydration-strategies-data-mount)
    - [Context & Component Unmounting (`removeComponents`)](#context--component-unmounting-removecomponents)
- [Cross-Bundle & UMD Idempotency](#cross-bundle--umd-idempotency)
- [Quality of Life Features](#quality-of-life-features)
    - [Component Options & Natural HTML Attributes](#component-options--natural-html-attributes)
    - [Event Binding (`data-action`) & Modifiers](#event-binding-data-action--modifiers)
    - [Event Delegation (`this.delegate`)](#event-delegation-thisdelegate)
    - [Scoped Query Helpers (`this.find` & `this.findAll`)](#scoped-query-helpers-thisfind--thisfindall)
    - [DOM Class & State Helpers (`this.toggleClass`, `this.addClass`, `this.removeClass`)](#dom-class--state-helpers-thistoggleclass-thisaddclass-thisremoveclass)
    - [Auto-Mounting](#auto-mounting)
- [TypeScript Support](#typescript-support)
- [Global Configuration](#global-configuration)
- [API Reference](#api-reference)
- [Performance Optimizations](#performance-optimizations)
- [Interactive Examples](#interactive-examples)
- [Integration with Swup](#integration-with-swup)
- [Integration with Lenis](#integration-with-lenis)

---

## Installation & Build Variants

Gia is compiled into three highly optimized build variants depending on the features you need. Load the UMD builds directly via script tag, or import the ESM (`.mjs`) builds via clean subpath imports.

| Build Variant  | Subpath Import | Description | UMD Gzip (Raw) | ESM Gzip (Raw) |
| -------------- | -------------- | ----------- | -------------- | -------------- |
| **Full Build** | `import { Component } from "gia"` | All framework features: async `require()`, auto-mounting, dynamic import loaders, observers, DOM scheduler, and full wildcard EventBus. | ~10.4 KB (27.7 KB) | ~10.2 KB (27.3 KB) |
| **Mini Build** | `import { BaseComponent } from "gia/mini"` | Drops `autoMount` MutationObserver, `data-action` auto-binding, `() => import(...)` loaders (skipped with a warning), and wildcard events (lightweight emitter). Keeps all observers, `Component` with async `require()`, and `loadScript()`/`loadStyle()`. | ~8.5 KB (22.4 KB) | ~8.3 KB (22.0 KB) |
| **Nano Build** | `import { BaseComponent } from "gia/nano"` | Bare minimum: on top of what Mini drops, it has no `Component` (extend `BaseComponent`), no `eventbus` export, no observers, no script loading, and does not mirror state to `data-*` attributes. Its components do not have the observer methods or `loadScript()`/`loadStyle()`. Keeps refs, options, state, `listen()`, `delegate()`, `signal`, `emit()`/`on()`/`channel()`, and the scheduler. | ~6.2 KB (16.3 KB) | ~6.0 KB (15.9 KB) |

```javascript
// Full build with modern ESM
import { Component, loadComponents, register, eventbus } from "gia";

// Or target the tiny Nano build (~6.0 KB gzipped)
import { BaseComponent, loadComponents, register } from "gia/nano";
```

```html
<!-- Example: Loading the full build via script tag -->
<script src="./dist/gia.full.umd.js"></script>

<!-- Or enable declarative zero-JS auto-mounting directly on the script tag! -->
<script src="./dist/gia.full.umd.js" data-auto-mount></script>

<!-- The same works for a module tag that loads a Gia ESM file itself -->
<script type="module" src="./dist/gia.full.mjs" data-auto-mount></script>
```

With `data-auto-mount`, Gia mounts on `DOMContentLoaded`, so the scripts after its tag can still register components, with `defer` and `type="module"` as well. Only an `async` tag may run later than that; it then mounts right away.

`data-auto-mount` only counts on the tag that loads that Gia bundle. When Gia is bundled into your own code (`import { … } from "gia"`), call `loadComponents()` (and `config.set("autoMountComponents", true)`) yourself; a `data-auto-mount` attribute on any other script is ignored.

> [!TIP]
> **UMD Superpowers & Head-Loading Safety**:
> - **Non-Destructive UMD Merging**: Third-party widgets and host pages merge cleanly onto `window.gia` without wiping registered components, and the most capable build (Full > Mini > Nano) provides the shared exports, so a lighter widget never downgrades the host. See [Cross-Bundle & UMD Idempotency](#cross-bundle--umd-idempotency).
> - **Head-Safe Execution**: `loadComponents()` can be called in `<head>`, inline, or with `<script defer>`. If the DOM is still loading (`document.readyState === "loading"`), Gia automatically defers execution to `DOMContentLoaded`.
> - **Global Window Auto-Discovery**: Component classes exposed on `window` (`window.Counter = class extends gia.Component {}`) are resolved from `window[componentName]` without manual registration. Note that a top-level `class Counter …` declaration does **not** create a `window` property, so either assign it to `window` explicitly or call `gia.register(Counter)`. For security, the `window` fallback only accepts classes derived from Gia's `BaseComponent`/`Component`; other global functions are never called from markup.

---

## Quick Start

### 1. Define the HTML markup

Mark the root element with `data-component` and assign `data-ref` to any child elements you need to interact with.

```html
<div class="counter" data-component="Counter">
	<button class="button" data-ref="decrementBtn" aria-label="Decrease">-</button>
	<output class="display" data-ref="display">0</output>
	<button class="button" data-ref="incrementBtn" aria-label="Increase">+</button>
</div>
```

### 2. Implement the component

```javascript
import { Component } from "gia";

class Counter extends Component {
	constructor(element) {
		super(element);

		this.ref = {
			display: null,
			incrementBtn: null,
			decrementBtn: null,
		};

		this.setState({ count: 0 });
	}

	mount() {
		// Component methods are automatically bound to `this`
		// this.listen() removes the listeners again when the component unmounts
		this.listen(this.ref.incrementBtn, "click", this.increment);
		this.listen(this.ref.decrementBtn, "click", this.decrement);

		// Initial render
		this.ref.display.textContent = this.state.count;
	}

	increment() {
		this.setState({ count: this.state.count + 1 });
	}

	decrement() {
		this.setState({ count: this.state.count - 1 });
	}

	// Automatically called in the next animation frame when state changes
	stateChange(changes) {
		if ("count" in changes) {
			this.ref.display.textContent = this.state.count;
		}
	}
}
```

### 3. Load and register your components

```javascript
import { register, loadComponents } from "gia";

// Approach A: Global registry with zero-argument auto-discovery
register(Counter);
loadComponents(); // Discovers and mounts all registered components across the page

// Approach B: Explicit dictionary scoping (the global registry is not consulted)
loadComponents({ Counter });

// Approach C: On-demand dynamic code-splitting via native dynamic imports
loadComponents({
	Counter: () => import("./Counter.js"),
});
```

---

## Component Lifecycle

```mermaid
graph TD
    A[loadComponents / autoMount] --> B["constructor()"]
    B --> C["require() (Asynchronous)"]
    C --> D["mount()"]
    D --> E["stateChange() (on setState)"]
    D --> F["unmount() (on DOM removal)"]
    F --> G["_destroy() (Observer/ref cleanup)"]
```

Gia components follow a strict lifecycle designed to optimize rendering performance and prevent memory leaks:

1. **`constructor(element)`**: Sets up defaults, defines `this.ref` targets, and sets initial state.
2. **`require()` (Async)**: _Available on `Component` (not `BaseComponent`)_. Performs on-demand script or style loading. Mount is deferred until this resolves.
3. **`mount()`**: Executes after constructor and dependencies are resolved. Bind custom events, construct third-party libraries, and bootstrap interactions here. **Bonus**: `mount()` can optionally return a cleanup function (e.g. `return () => clearInterval(timer)`), which executes automatically upon unmount.
4. **`stateChange(changes)`**: Invoked inside `requestAnimationFrame` when state values change. Never called before `mount()`: changes made earlier (e.g. `setState()` in the constructor while `require()` is pending) update the `data-*` attributes right away and reach `stateChange()` in the first frame after `mount()`.
5. **`unmount()`**: Runs when the component is destroyed (e.g. element removed from DOM). Clean up custom event listeners, timelines, or third-party instances here. Only runs if `mount()` ran, so it is skipped for a component destroyed while its `require()` was still pending.
6. **`_destroy()`**: Internal lifecycle step. Aborts `this.signal`, removes the listeners and subscriptions of `listen()`, `delegate()`, `on()` and `data-action`, calls mount cleanup, runs `unmount()`, restores the attributes that mirrored state, unsubscribes all unified observers, and disconnects elements from memory.

---

## Core Concepts

### The Ref System (`this.ref`)

Instead of writing repetitive `document.querySelector` statements, Gia pre-indexes elements containing `data-ref` inside your component's root context.

#### Configuration Rules

- Set reference keys to `null` to resolve to a **single element**.
- Set reference keys to `[]` to resolve to an **array of elements**.
- Set `this.ref` to an empty object `{}` to automatically grab all refs as arrays.

```html
<div data-component="Gallery">
	<button data-ref="prev">Previous</button>
	<button data-ref="next">Next</button>
	<div data-ref="slides">Slide 1</div>
	<div data-ref="slides">Slide 2</div>
</div>
```

```javascript
class Gallery extends Component {
	constructor(element) {
		super(element);
		this.ref = {
			prev: null, // Single HTMLElement
			next: null, // Single HTMLElement
			slides: [], // Array of HTMLElements
		};
	}
}
```

> [!TIP]
> **Nested Component Isolation & Namespacing**:
> By default, Gia isolates references: an element with `data-ref="btn"` is strictly bound to its closest ancestor component. A parent component will **never** accidentally capture refs or actions from inside a child component.
> The child's root element itself is part of the parent's markup, so `<div data-component="Child" data-ref="child">` is a ref of the parent, at any depth. Use it to reach a child: `getComponentFromElement(this.ref.child)`.
> If a parent component needs to deliberately target an element nested inside a child component, prefix the ref with the parent component's name as written in its `data-component` attribute: `<div data-ref="ParentComponent:nestedItem">`. Because the prefix comes from the markup, it keeps working when a minifier renames your classes. The class name is accepted as a prefix too, so markup written against it keeps working when a component is registered under a different name.
> Don't mix both forms for one ref: as soon as one `ParentComponent:item` exists, every plain `data-ref="item"` of that component is ignored, and Gia logs a warning.

---

### State & Reactivity (`this.setState`)

State should be mutated using `this.setState()`. When state properties change, Gia queues a callback to `stateChange()` in the next animation frame, preventing layout thrashing. `this.setState` accepts an object or a functional updater to prevent race conditions during rapid state transitions:

```javascript
// Object syntax
this.setState({ activeTab: 2 });

// Functional updater syntax (safe against stale closure race conditions)
this.setState((prevState) => ({ count: prevState.count + 1 }));
```

#### State-to-Attribute Auto-binding

Gia automatically serializes primitive state properties (`boolean`, `string`, and `number` types) into `data-` attributes on the root element. CamelCase state keys are translated to kebab-case:

- `isOpen: true` ➔ `data-is-open="true"`
- `status: "loading"` ➔ `data-status="loading"`
- `status: null` (or `undefined`, or an object) after a primitive ➔ `data-status` is removed

When the component is destroyed (after `unmount()`), these attributes get back the value they had in the markup, or are removed if they weren't there. A component mounted on the same element again therefore starts from its original options, not from old state.

State keys that would map to attributes Gia reads itself (`component`, `ref`, `options`, `action`, `mount`) are never mirrored, so state can't turn the element into another component or rebind its actions. They remain normal state and are still passed to `stateChange()`.

The Nano build does not mirror state: set the attributes you need in `stateChange()` there.

This allows you to control component styling entirely through CSS, removing the need for verbose class-toggling code:

```css
[data-component="Sidebar"] {
	transform: translateX(-100%);
	transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
[data-component="Sidebar"][data-is-open="true"] {
	transform: translateX(0);
}
```

---

### AbortSignal & Auto-Cleanup (`this.signal`)

Every Gia component provides a lazily instantiated `AbortSignal` via `this.signal` that is automatically aborted whenever the component unmounts. This completely eliminates manual event listener cleanup and memory leaks.

#### 1. Zero-Boilerplate Event Listeners with `this.listen()`
You can use the built-in `this.listen()` helper method. Gia keeps track of its listeners and detaches all of them when the component unmounts, at the moment `this.signal` aborts and before `unmount()` runs:

```javascript
class KeyboardNav extends Component {
	mount() {
		// 1-line leak-proof listeners that automatically unbind on unmount!
		this.listen(window, "keydown", this.handleKey);
		this.listen(document, "pointermove", this.handleMove);
		this.listen("click", this.handleClick); // Target defaults to this.element
	}
}
```

You can also pass `this.signal` directly into standard `addEventListener`. Prefer `this.listen()` where you can: browsers take several times as long to add and remove a listener that has a signal, and a component that never reads `this.signal` needs no `AbortController` at all.

```javascript
class KeyboardNav extends Component {
	mount() {
		window.addEventListener("keydown", this.handleKey, { signal: this.signal });
	}
}
```

#### 2. Auto-Canceling Async Operations
Pass `this.signal` to `fetch()` or async APIs to cancel in-flight network requests if the component is unmounted before the response arrives:

```javascript
class ProductCard extends Component {
	async mount() {
		try {
			const res = await fetch(`/api/products/${this.options.id}`, { signal: this.signal });
			const data = await res.json();
			this.setState({ data });
		} catch (err) {
			if (err.name === "AbortError") return; // Cleanly handled cancellation
			console.error(err);
		}
	}
}
```

#### 3. Returning a Cleanup Function from `mount()`
Similar to React `useEffect` or Svelte, `mount()` can optionally return a cleanup function. Gia calls this cleanup function right before `unmount()`:

```javascript
class LiveClock extends Component {
	mount() {
		const timer = setInterval(this.tick, 1000);
		// Automatically executed on unmount
		return () => clearInterval(timer);
	}
}
```

#### 4. Checking Mount State (`this.isMounted`)
Inspect `this.isMounted` (boolean) to safely guard asynchronous callbacks from touching state or DOM after an element has left the page:

```javascript
if (this.isMounted) {
	this.setState({ loaded: true });
}
```

---

### Centralized Observers

Instantiating multiple `IntersectionObserver` or `ResizeObserver` instances can lead to severe browser performance bottlenecks. Gia shares centralized, global observer instances and window listeners across all components. It also handles automatic unsubscription during the `unmount` phase, ensuring zero memory leaks. As with an observer of its own, every `observeIntersection` and `observeResize` callback is first called with the element's current state, even if another component already observes that element.

Gia provides four primary observer APIs built directly into `BaseComponent`:

#### 1. Intersection (`observeIntersection`)

Instead of each component creating its own `IntersectionObserver`, Gia groups elements by their observer options (like `threshold`, `rootMargin` and `scrollMargin`) and monitors them using a shared, global observer.

- **Usage**: `this.observeIntersection(element, callback, options)`
- **Auto-Unobserve (`once: true`)**: Pass `{ once: true }` to automatically stop observing as soon as the element intersects once (perfect for reveal animations, fade-ins, and one-off asset hydration):
  `this.observeIntersection(this.element, ([entry]) => entry.target.classList.add("revealed"), { once: true, threshold: 0.2 });`
- **Best for**: Lazy-loading images, scroll-triggered animations (like `Reveal`), and pausing heavy tasks (like canvas physics) when out of view.

#### 2. Element Resize (`observeResize`)

Monitors changes to an element's dimensions using a single, globally shared `ResizeObserver`.

- **Usage**: `this.observeResize(element, callback)`
- **Best for**: Responsive components, canvas resizing, and custom text-scaling utilities (like `TextFit`).

#### 3. Global Scroll (`observeScroll`)

Attaches to a single centralized window scroll listener. Instead of forcing the browser to synchronously recalculate layout by reading `window.scrollY` inside your callback, Gia passes a pre-calculated `payload` containing the current scroll position and velocity. The velocity comes from [Lenis](#integration-with-lenis); without it, `payload.velocity` is always `0`.

- **Usage**: `this.observeScroll((payload) => console.log(payload.scroll, payload.velocity))`
- **Bonus**: If the popular [Lenis](https://lenis.studiofreight.com/) smooth scroll library is detected globally (`window.lenis`), Gia automatically hooks into its optimized `requestAnimationFrame` scroll tick instead of the native DOM scroll event.

#### 4. Window Resize (`observeWindowResize`)

Attaches to a single centralized window resize listener (which also fires when a device rotates) to prevent multiple components from binding heavy resize events simultaneously.

- **Usage**: `this.observeWindowResize((payload) => console.log(payload.width, payload.height))`

#### 5. Media Queries & Preferences (`observeMediaQuery`)

Monitors CSS media queries (e.g. responsive breakpoints, dark mode, reduced motion) using centralized `window.matchMedia` listeners. It executes immediately with the initial match value and cleans up automatically on unmount:

- **Usage**: `this.observeMediaQuery("(min-width: 768px)", (matches) => this.setState({ isDesktop: matches }))`
- **Best for**: Responsive layout switches, syncing dark/light theme state, and respecting accessibility preferences (`(prefers-reduced-motion: reduce)`).

**Example implementation:**

```javascript
class TrackingComponent extends Component {
	mount() {
		this.observeIntersection(this.element, this.handleIntersection, { threshold: 0.5 });
		this.observeResize(this.element, this.handleElementResize);
		this.observeScroll(this.handleScroll);
		this.observeWindowResize(this.handleWindowResize);
	}

	handleIntersection([entry]) {
		if (entry.isIntersecting) {
			entry.target.classList.add("in-view");
		}
	}

	handleElementResize([entry]) {
		console.log("Element width:", entry.contentRect.width);
	}

	handleScroll(payload) {
		// Safely read from payload to avoid layout thrashing!
		this.element.style.transform = `translateY(${payload.scroll * 0.5}px)`;
	}

	handleWindowResize(payload) {
		console.log("Window bounds:", payload.width, payload.height);
	}
}
```

---

### DOM Scheduling (Measure & Mutate)

To completely eliminate layout thrashing (forced synchronous layouts), Gia includes a built-in DOM scheduler inspired by [FastDOM](https://github.com/wilsonpage/fastdom). It batches all DOM reads and writes across your entire application into a single `requestAnimationFrame` loop.

Inside a component, use `this.measure()` and `this.mutate()`:

```javascript
class Tooltip extends Component {
	align() {
		// 1. Measure phase: Read from the DOM
		this.measure(() => {
			const targetRect = this.target.getBoundingClientRect();
			const tooltipRect = this.element.getBoundingClientRect();

			const left = targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2);

			// 2. Mutate phase: Write to the DOM (still in the same frame)
			this.mutate(() => {
				this.element.style.transform = `translateX(${left}px)`;
				this.element.style.opacity = "1";
			});
		});
	}
}
```

If the component is destroyed before the frame runs, its tasks are skipped, so they never run into `this.element` being `null` and need no cleanup in `unmount()`. Both return a task that `gia.clear(task)` cancels earlier.

The global `gia.measure()` and `gia.mutate()` do the same without being tied to a component. Use them:

- outside of components;
- for work that must run even if the component is gone by then, such as removing a class from `<html>` in `unmount()`;
- for animation loops that should not allocate anything per frame: pass the same bound method every time (`gia.mutate(this.tick)`) and call `gia.clear(this.tick)` in `unmount()`.

As long as components read the DOM only in a measure task and write to it only in a mutate task, they can't trigger write-then-read layout thrashing: in each frame, all scheduled reads across the entire page run before any scheduled write.

---

### On-Demand Dependencies (`require`)

Keep your initial bundle size tiny by lazy-loading heavy third-party dependencies only when a component that actually needs them is present on the page.

You can load dependencies either **directly via URL/CDN** or by referencing existing `<script id="..." data-src="...">` tags in the HTML. Gia handles concurrency automatically: if multiple components request the same script simultaneously, Gia only downloads it once and resolves all component promises when it finishes.

```javascript
class Tooltip extends Component {
	async require() {
		// Direct URL / CDN loading:
		await Promise.all([
			this.loadScript("https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js", "confetti"),
			this.loadStyle("/assets/css/tooltip.css")
		]);

		// Or tag-based lazy loading with data-src/data-href:
		// await this.loadScript("floating-ui-js", "FloatingUI");
	}

	mount() {
		// Dependencies are fully loaded and injected before mount() runs
		console.log(window.confetti);
	}
}
```

**How a tag is found**: by its exact ID first, then by the ID plus `-js` (scripts) or `-css` (stylesheets). This matches how **WordPress** names enqueued assets, so the handle you enqueue with is enough:

```php
wp_enqueue_script('swiper', 'https://cdn.example.com/swiper.min.js'); // <script id="swiper-js" src="...">
wp_enqueue_style('swiper', 'https://cdn.example.com/swiper.min.css'); // <link id="swiper-css" href="...">
```

```javascript
await Promise.all([this.loadScript("swiper", "Swiper"), this.loadStyle("swiper")]);
```

A suffixed match is only used if it is the right tag type, so an unrelated `<div id="swiper">` does not get in the way. Tags that were already loaded before `loadScript()`/`loadStyle()` is called (a regular `<script src>`, or an asset WordPress printed normally) resolve as well, instead of waiting for a `load` event that already fired.

---

### Global Eventbus & Component Pub/Sub

Decouple your components by communicating through a global, zero-GC event bus. Components can use the built-in `this.emit()` and `this.on()` helper methods: `this.on()` subscriptions end with the component, so they are **100% leak-proof and clean up automatically on unmount**:

```javascript
// Component A (Emitter)
class ProductCard extends Component {
	addToCart() {
		this.emit("productAdded", { id: 101, name: "Premium Widget" });
	}
}

// Component B (Receiver)
// Automatically unsubscribes when this component unmounts!
class CartPreview extends Component {
	mount() {
		this.on("productAdded", this.handleProductAdded);
	}

	handleProductAdded(data) {
		console.log(`Updating cart with product: ${data.name}`);
	}
}
```

#### Wildcard Subscriptions (`*` and `prefix:*`)

The Full build's event bus supports wildcard patterns without sacrificing zero-GC performance on standard emissions (Mini and Nano match exact event names only):

- **Namespace / Prefix Wildcards**: `eventbus.on("cart:*", handler)` or `eventbus.on("cart.*", handler)` receives any event starting with `cart:` or `cart.`, such as `cart:add`, `cart:remove`, `cart:checkout`.
- **Global Wildcards**: `eventbus.on("*", handler)` catches every event emitted across the entire application (useful for telemetry, analytics, and debugging).
- **Zero-GC Optimization**: An internal counter (`_hasWildcards`) ensures that when no wildcards are active, `eventbus.emit()` completely bypasses string-splitting and prefix checks with zero overhead.

```javascript
// Listen to all cart-related events
this.on("cart:*", (event) => {
	console.log(`Cart action fired: ${event._name}`, event);
});

// Global audit logger
eventbus.on("*", (event) => {
	analytics.track(event._name, event);
});
```

Handlers receive the object you emit, tagged with the event name as `_name` (a missing or primitive payload becomes `{ _name }`). A frozen or sealed payload can't be tagged, so it is delivered unchanged without `_name`.

A handler that throws doesn't affect anyone else: the error is logged, the remaining handlers still run, and `emit()` never throws because of a handler.

#### Namespaced Channels (`this.channel` & `eventbus.channel`)

For feature-driven architectures, create lightweight scoped channels to avoid writing repetitive prefix strings:

```javascript
class ProductCard extends Component {
	mount() {
		// Scoped to "cart:" namespace with automatic cleanup on unmount!
		this.cart = this.channel("cart");
	}

	addToCart() {
		this.cart.emit("add", { id: 101, name: "Premium Widget" }); // Emits "cart:add"
	}
}

class CartDrawer extends Component {
	mount() {
		const cart = this.channel("cart");
		cart.on("add", this.handleAdd); // Listens to "cart:add"
	}

	handleAdd(data) {
		console.log("Added item:", data);
	}
}
```

---

## Mounting Ergonomics & Registry

Gia offers flexible, zero-friction patterns for registering, mounting, prioritizing, and unmounting components across pages, asynchronous containers, and PJAX/Swup transitions.

### Zero-Boilerplate Auto-Discovery (`loadComponents`)

You can invoke `loadComponents()` without arguments. Gia will automatically discover all registered components across the entire document. You can also pass a container element as the only argument to scope auto-discovery to that container:

```javascript
import { register, loadComponents } from "gia";

// 1. Register components globally
register(Header);
register(Modal);

// 2. Mount across the entire page (zero arguments)
loadComponents();

// Or scope auto-discovery to an injected container or AJAX fragment:
const fragment = document.querySelector("#cart-flyout");
loadComponents(fragment);
```

### Named Component Registration (`register`)

The `register()` helper makes components globally discoverable via `window.gia.components` and optionally sets their mounting priority:

```javascript
import { register } from "gia";
import { ImageHolder } from "./ImageHolder.js";

// Basic registration (uses class name ImageHolder)
register(ImageHolder);

// Register with mounting priority
register(ImageHolder, { priority: 100 });

// Register under an explicit name (survives minified production builds)
register(ImageHolder, { name: "ImageHolder" });
```

> [!IMPORTANT]
> Without `name`, `register()` uses the class's own name (`ImageHolder.name`). Production minifiers rename classes (a Vite build turns it into something like `"Ue"`), so `data-component="ImageHolder"` would no longer match. Either pass `{ name }`, keep class names in your bundler (esbuild `keepNames: true`, Terser `keep_classnames: true`), or pass an explicit object such as `loadComponents({ ImageHolder })`, whose keys are never renamed. Gia logs an error when a registered name looks minified.

### Component Mounting Priority

By default, Gia parses the DOM and mounts components in natural top-to-bottom order. However, if critical components must initialize first (e.g. layout calculators, hero sliders, or analytics), you can specify a mounting priority:

**Option 1: Using `register` (Recommended)**
```javascript
import { register, loadComponents } from "gia";

register(ImageHolder, { priority: 100 });
register(HeroSlider, { priority: 50 });
register(AnalyticsTracking); // defaults to priority 0

loadComponents();
```

**Option 2: Using Class Statics**
```javascript
class ImageHolder extends Component {
	static priority = 100;

	mount() {
		// Runs before lower-priority components!
	}
}
```

Components with identical priorities safely preserve their natural DOM order.

### Lazy Hydration Strategies (`data-mount`)

To optimize Core Web Vitals (INP, LCP, TBT) and prevent main-thread congestion during initial page load, Gia supports declarative lazy hydration out of the box via the `data-mount` (or `g-mount`) attribute:

#### 1. Visibility Hydration (`data-mount="visible"`)
Components with `data-mount="visible"` defer instantiation and mounting until the element enters (or is within 200px of) the viewport. All of them share a single native `IntersectionObserver`, which is released once nothing is waiting:
```html
<!-- Hydrates only when scrolled near the viewport -->
<div data-component="ComplexReviewsWidget" data-mount="visible">
    <!-- Heavy DOM or widget markup -->
</div>
```
- **Automatic Disconnect Guards**: If a deferred element is removed from the DOM before it becomes visible, Gia never creates a ghost instance for it.
- **Cancelled by `removeComponents()`**: Removing components (via `removeComponents()`, `destroyInstance()`, or auto-mount when the element leaves the DOM) also cancels pending `visible`/`idle` mounts and pending lazy `import()` loaders, so nothing mounts after a page transition has torn the content down.
- **Async Dynamic Import Synergy**: Works seamlessly with dynamic import loaders (`() => import(...)`), so the JavaScript bundle for the component is neither fetched nor executed until the element is actually scrolled into view!

#### 2. Idle Hydration (`data-mount="idle"`)
Components with `data-mount="idle"` defer instantiation until the browser's main thread becomes idle using `requestIdleCallback` (with automatic fallback):
```html
<!-- Hydrates during browser idle time without blocking initial paint or user interactions -->
<div data-component="AnalyticsTracker" data-mount="idle"></div>
```

### Context & Component Unmounting (`removeComponents`)

When using client-side routers (like Swup, Barba.js, Turbo) or dynamically removing DOM nodes, `removeComponents()` cleanly tears down all component instances, fires their `unmount()` lifecycle methods, aborts their `this.signal` controllers, and removes all references.

You can pass a container DOM element, or pass `(components, context)` interchangeably:

```javascript
import { removeComponents } from "gia";

// Unmount all Gia components inside a container before replacing it
const container = document.querySelector("#swup-container");
removeComponents(container);
```

---

## Cross-Bundle & UMD Idempotency

When integrating Gia into complex architectures, micro-frontends, design systems, or third-party embeddable widgets, multiple bundles or scripts may coexist on the same page. Gia is built from the ground up to be 100% idempotent and crash-proof in multi-bundle environments:

1. **Shared Universal Instance Store (`window.__gia_store__`)**:
   Component instances are tracked in a shared `WeakMap` singleton attached to `globalThis.__gia_store__`. Even if the main page imports `gia/mini` and a third-party widget imports its own bundled `gia/nano`, an element will **never be double-mounted**, and calls to `getComponentFromElement()` retrieve the correct instance across bundle boundaries.

2. **Shared Animation & Batch Scheduler (`window.__gia_scheduler__`)**:
   FastDOM `measure()` and `mutate()` operations share a unified frame-loop queue. Multiple bundles cooperate within a single `requestAnimationFrame` tick, eliminating layout thrashing and animation stutter.

3. **Shared Universal Event Bus (`window.__gia_eventbus__`)**:
   The `eventbus` emitter is shared globally across all bundles via `globalThis.__gia_eventbus__`. Micro-frontends or third-party embeddable widgets importing different Gia bundles can communicate seamlessly via `eventbus.emit()` and `eventbus.on()`. If a Mini bundle created the bus first, a Full bundle loaded later upgrades that same bus in place (keeping every existing listener), so wildcard listeners work page-wide regardless of load order.

4. **Cross-Bundle Lifecycle**:
   A component class built on one bundle can be mounted, updated, and destroyed by any other bundle's `loadComponents()`, `removeComponents()`, `destroyInstance()`, or auto-mount observer. The small lifecycle protocol bundles call on each other's instances (`_load`, `_destroy`) is excluded from property mangling, and Gia component classes are recognised via `Symbol.for("gia.component")`, which is identical in every bundle. Each element is mounted at most once, even when `loadComponents()` runs repeatedly or a lazy (`data-mount`, `import()`) mount is still pending.

5. **UMD Merging: the Most Capable Bundle Wins**:
   When several UMD builds (`gia.full.umd.js`, `gia.mini.umd.js`, `gia.nano.umd.js`) load on the same page, they merge onto the existing `window.gia` object instead of replacing it, and registered components (`gia.components`) are always kept. Same-named exports (`gia.loadComponents`, `gia.Component`, …) are ranked by build tier, **Full > Mini > Nano**:
   - a more capable bundle replaces the exports of a less capable one, so loading Full after a Nano widget upgrades `window.gia`;
   - an equal or less capable bundle only fills in exports that are still missing, so a Mini or Nano widget loaded after the Full host can never downgrade it (the host's lazy `import()` loaders, auto-mounting, etc. keep working). On a tie, the first bundle wins.

   This applies to plain `<script>` loading only; `require()`/AMD consumers receive their own bundle's exports as usual.

6. **One Auto-Mount Observer per Page (`window.__gia_automount__`)**:
   With auto-mounting enabled, every Full bundle shares a single `MutationObserver` and a single `config.set` hook, so a second bundle never doubles the work, and `config.set("autoMountComponents", false)` stops auto-mounting page-wide.

---

## Quality of Life Features

### Component Options & Natural HTML Attributes

Gia provides two clean ways to configure components directly from HTML:

#### 1. Individual HTML Attributes (Zero-JSON, Natural Ergonomics)
Instead of writing inline JSON, you can pass individual `data-[key]` (or `g-[key]`) attributes using kebab-case. Gia matches them to your defaults and automatically coerces primitive types (booleans, numbers, strings):

```html
<div data-component="Slider"
     data-speed="500"
     data-autoplay
     data-loop="false"
     data-theme="dark">
</div>
```

```javascript
class Slider extends Component {
	mount() {
		// Define default options:
		this.options = {
			speed: 300,
			autoplay: false,
			loop: true,
			theme: "light",
		};

		console.log(this.options.speed);    // 500 (number)
		console.log(this.options.autoplay); // true (boolean from empty attribute flag)
		console.log(this.options.loop);     // false (boolean from "false")
		console.log(this.options.theme);    // "dark" (string)
	}
}
```

Coercion follows the type of each default: a **string** default always keeps the attribute verbatim (`data-zip="007"` stays `"007"`, `data-label="true"` stays `"true"`). For other defaults, `"true"`/`"false"` become booleans, an empty attribute on a boolean default means `true`, and numeric strings become numbers.

#### 2. JSON Attributes (`data-options`)
For complex or nested configurations, you can pass a JSON string via `data-options`:

```html
<div data-component="Slider" data-options='{"speed": 500, "pagination": {"clickable": true}}'></div>
```

> [!NOTE]
> **Options Precedence**: Defaults < options passed to `createInstance()` < Individual `data-[key]` attributes < JSON `data-options`. This allows individual HTML attributes to set general behavior while `data-options` can provide explicit overrides.

---

### Event Binding (`data-action`) & Modifiers

By setting `config.set("autoBindActions", true)`, Gia parses `data-action` attributes and automatically binds matching component methods as event listeners, eliminating manual listener setup and teardown.

**Syntax**: `data-action="event.modifier->methodName"` or `data-action="event.modifier:methodName"` (space-separated for multiple bindings).

```html
<div data-component="InteractiveCard">
	<!-- Event and keyboard modifiers -->
	<input data-action="keydown.enter.prevent->submitForm keydown.esc->cancelEdit" />
	
	<!-- Modal backdrop: .self ensures clicks inside dialog do NOT trigger onClose -->
	<div class="modal" data-action="click.self->onClose">
		<div class="modal-dialog">Dialog Content</div>
	</div>
</div>
```

Actions are bound right before `mount()`, so they never fire while `require()` is still loading, and methods defined as class fields (`go = () => { … }`) work as well.

#### Actions in Dynamic Markup

- With [auto-mounting](#auto-mounting) enabled, `data-action` elements added to, moved between, or removed from mounted components are bound and released automatically.
- Without it, call `this.updateRefs()` after changing the component's markup. It binds new `data-action` elements and releases removed ones; elements that are already bound are left alone.
- Changing the `data-action` attribute of an element that is already bound has no effect.
- A `data-action` on a child component's root element belongs to the child, not to the component around it.

#### Supported Action Modifiers

- `.prevent`: Automatically invokes `e.preventDefault()`.
- `.stop`: Automatically invokes `e.stopPropagation()`.
- `.once`: Automatically removes the listener after the first trigger. Events rejected by `.self`, `.outside`, or a keyboard modifier don't count.
- `.self`: Only invokes handler if `e.target` is the element itself (perfect for modal backdrops).
- `.outside`: Invokes handler when a click/event occurs **outside** the element on the document (perfect for dropdowns, popovers, drawers, and menus).
- `.debounce` / `.debounce.300`: Automatically debounces rapid event calls (defaults to 200ms, or specify milliseconds like `.debounce.300` or `.debounce-500`).
- `.throttle` / `.throttle.100`: Automatically throttles rapid scroll, touch, or drag events (defaults to 100ms, or specify milliseconds like `.throttle.150`).
- Other modifiers apply to every event before `.debounce`/`.throttle`: `submit.prevent.debounce` prevents each submit right away, and with `keydown.enter.debounce` other keys never replace a pending Enter.
- `.passive`: Attaches listener with `{ passive: true }` to avoid blocking the main scrolling thread on touch devices.
- `.capture`: Attaches listener in the capture phase.
- **Keyboard Modifiers**: Filter keyboard events so handlers fire only when specific keys are pressed:
  - `.enter`: Triggers only on Enter.
  - `.esc` / `.escape`: Triggers only on Escape.
  - `.space`: Triggers only on Spacebar.
  - `.tab`: Triggers only on Tab.
  - `.arrow-up`, `.arrow-down`, `.arrow-left`, `.arrow-right` (or `.up`, `.down`, `.left`, `.right`): Triggers on arrow navigation.

> [!IMPORTANT]
> **Best Practice**: Use `event.currentTarget` in handlers when you need the element holding the `data-action` attribute, or inspect `event.target` for the exact clicked node.

---

### Event Delegation (`this.delegate`)

For lists with dynamically added items or high-frequency element groups, `this.delegate()` provides clean, leak-proof event delegation scoped strictly to your component:

```javascript
class TodoList extends Component {
	mount() {
		// Listens for clicks on any .delete-btn inside this.element (now or in the future)
		this.delegate(".delete-btn", "click", (event, target) => {
			console.log("Deleted item ID:", target.dataset.id);
			target.closest(".todo-item").remove();
		});

		// Supports method names, once: true, and manual unlisten handles
		const unbind = this.delegate(".item-link", "click", "handleLinkClick", { once: true });
	}

	handleLinkClick(event, target) {
		console.log("Clicked item:", target);
	}
}
```

- **Inherits Auto-Cleanup**: Automatically removed when the component unmounts, like every `this.listen()` listener.
- **Target Argument & delegateTarget**: Handlers receive `(event, target)`, and `event.delegateTarget` is set to the matching selector element.
- **Containment Safety**: Confirms `this.element.contains(target)` to prevent bubbling matches outside the component root.

---

### Scoped Query Helpers (`this.find` & `this.findAll`)

Eliminate verbose `this.element.querySelector` calls with clean, scoped helpers built into `BaseComponent`:

```javascript
class Gallery extends Component {
	mount() {
		// Single element scoped to component root (Element | null)
		const mainImage = this.find(".main-image");

		// Array of elements scoped to component root (standard Array with .map, .filter, etc.)
		const thumbnails = this.findAll(".thumbnail");
		thumbnails.map((thumb) => thumb.classList.add("loaded"));
	}
}
```

---

### DOM Class & State Helpers (`this.toggleClass`, `this.addClass`, `this.removeClass`)

Manipulate CSS classes and states with zero boilerplate. These methods operate on `this.element` by default, or accept a scoped selector string / child element:

```javascript
class AccordionItem extends Component {
	toggleOpen(isOpen) {
		// Toggle class on root element with boolean condition
		this.toggleClass("is-open", isOpen);

		// Add/remove classes on child elements via scoped selectors
		if (isOpen) {
			this.addClass(".panel", "expanded");
			this.removeClass(".icon", "rotate-0");
		} else {
			this.removeClass(".panel", "expanded");
			this.addClass(".icon", "rotate-0");
		}
	}
}
```

---

### Auto-Mounting

By default, components are loaded manually with `loadComponents()`. By enabling `config.set("autoMountComponents", true)`, Gia uses a `MutationObserver` to automatically detect newly injected HTML and mount or unmount instances automatically.

```javascript
import { config, register, loadComponents } from "gia";

config.set("autoMountComponents", true);
register(MyComponent);
loadComponents();

// Anytime `<div data-component="MyComponent">` is added to the DOM, it mounts automatically.
// Example: document.body.innerHTML += '<div data-component="MyComponent">Dynamically Injected</div>';
```

The observer also follows the `data-component` attribute of elements that are already in the page, and nothing else:

- **Added** (`el.setAttribute("data-component", "Tabs")`): the component mounts.
- **Changed** to another name: the old instance is destroyed and the new component mounts.
- **Removed**: the instance is destroyed.
- **Moved** (e.g. re-sorting a list with `appendChild`): the instance and its state are kept.

Everything one DOM change adds is mounted as one batch, so [mounting priority](#component-mounting-priority) applies across all of it, not just within each inserted node.

---

## TypeScript Support

Gia ships with full, native TypeScript type declarations (`types/index.d.ts`, `types/mini.d.ts`, and `types/nano.d.ts`) supporting generic component types for **State**, **Options**, and **Refs**:

```typescript
import { BaseComponent, Component, loadComponents } from "gia";

interface CounterState {
	count: number;
}

interface CounterOptions {
	step: number;
}

interface CounterRefs {
	incrementBtn: HTMLButtonElement | null;
	display: HTMLOutputElement | null;
}

export default class Counter extends BaseComponent<CounterState, CounterOptions, CounterRefs> {
	constructor(element: Element, options?: Partial<CounterOptions>) {
		super(element, options);
		this.ref = { incrementBtn: null, display: null };
		this.options = { step: 1 };
		this.setState({ count: 0 });
	}

	mount() {
		// Fully typed refs and options with autocompletion!
		this.listen(this.ref.incrementBtn, "click", () => {
			this.setState({ count: this.state.count + this.options.step });
		});

		// The event type follows from the event name
		this.listen("keydown", (event) => {
			if (event.key === "Escape") this.setState({ count: 0 });
		});

		// Return optional cleanup function
		return () => {
			console.log("Counter unmounted!");
		};
	}

	stateChange(changes: Partial<CounterState>) {
		if (changes.count !== undefined && this.ref.display) {
			this.ref.display.textContent = String(changes.count);
		}
	}
}

// Type-checked component registry
loadComponents({ Counter });
```

- **Assign `ref` and `options` in the constructor**, as above. Class fields (`ref = { … }`) don't work with the usual compiler settings, because they replace Gia's accessors.
- **Custom events** in `listen()` and `delegate()` are a plain `Event`; annotate the handler to narrow them: `(event: CustomEvent<Item>) => …`.
- **`delegate()`** types the element from its annotation: `this.delegate(".btn", "click", (event, button: HTMLButtonElement) => …)`.
- **Script tag builds:** `window.gia` is typed too, and so is the global `gia` in files without `import` or `export` (elsewhere it needs `allowUmdGlobalAccess`).

---

## Global Configuration

Customize the framework's behavior using the global `config` object:

```javascript
import { config } from "gia";

// Customize data attribute prefix (e.g. 'g' searches for 'g-component' instead of 'data-component')
config.set("attrPrefix", "data");

// Enable MutationObserver to automatically mount and unmount components on DOM tree changes
config.set("autoMountComponents", true);

// Toggle automatic binding of data-action attributes
config.set("autoBindActions", true);
```

---

## API Reference

### Global Exports

- **`loadComponents([components], [context])`**: Discovers and mounts components. Supports zero-boilerplate calling:
  - `loadComponents()` — mounts all registered components across `document.documentElement`.
  - `loadComponents(container)` — scopes auto-discovery of all registered components to `container`. If `container` is `null` (e.g. a `querySelector()` without a match), nothing is mounted and a warning is logged.
  - `loadComponents(components, [context])` — mounts an explicit dictionary of components scoped to `context` (defaults to `document.documentElement`).
- **`register(ComponentClass, [options])`**: Registers a component class globally in `window.gia.components`. Options: `{ priority?: number, name?: string }`; `name` defaults to the class name (pass it explicitly for minified builds). With the full build it also takes a lazy loader, which needs a `name`: `register(() => import("./Slider.js"), { name: "Slider" })`.
- **`removeComponents([components], [context])`**: Destroys and cleans up all component instances inside the target context. Accepts `removeComponents(container)` or `removeComponents(components, context)` interchangeably.
- **`createInstance(element, componentName, ComponentClass, [options])`**: Manually attaches and mounts a component instance on a DOM element (for a `Component`, `mount()` runs once `require()` resolves). Returns the instance, or the existing one if the element already has a component. `options` override the component's defaults; a component with its own constructor must forward them: `constructor(element, options) { super(element, options); … }`.
- **`destroyInstance(element)`**: Dismantles a component instance, triggering its `unmount()` lifecycle, aborting `this.signal`, and cleaning memory references.
- **`getComponentFromElement(element)`**: Retrieves the active component instance associated with a DOM node or an element ID string.
- **`eventbus`**: Unified zero-allocation event emitter supporting wildcards (`*`, `prefix:*`) and channels. Methods:
  - `eventbus.emit(event, [data])`: Emits an event with optional payload.
  - `eventbus.on(event, handler, [options])`: Attaches an event listener. Supports `{ signal, once }`. Returns a function that removes it.
  - `eventbus.once(event, handler, [options])`: Attaches a single-execution event listener. Returns a function that removes it.
  - `eventbus.off(event, [handler])`: Removes one or all listeners for an event. Returns how many were removed.
  - `eventbus.channel(namespace)`: Returns a scoped `{ emit, on, once, off }` channel with namespaced events (`${namespace}:${event}`).
- **`measure(callback, [context])`**: Schedules a DOM read operation for the next frame's measure phase. Returns a task reference.
- **`mutate(callback, [context])`**: Schedules a DOM write operation for the next frame's mutate phase. Returns a task reference.
- **`clear(task)`**: Cancels a scheduled measure or mutate task.
- **`config`**: Global configuration manager. Methods: `config.get(key)`, `config.set(key, value)`.
- **`utils`**: High-performance DOM and function utilities:
  - `utils.debounce(fn, wait)`: Debounce with `.cancel()` and context preservation.
  - `utils.throttle(fn, wait)`: Throttle with `.cancel()`, leading/trailing execution, and context preservation.
  - `utils.toggleClass(element, className, [condition])`: Toggles single or space-separated classes on an element.
  - `utils.addClass(element, className)`: Adds class(es) to an element or collection.
  - `utils.removeClass(element, className)`: Removes class(es) from an element or collection.
  - `utils.query(selector, [context])`: Scoped `querySelector`.
  - `utils.queryAll(selector, [context])`: Scoped `querySelectorAll`.
  - `utils.triggerEvent(element, eventName, [detail], [options])`: Dispatches a custom DOM event.

### BaseComponent API

Names that start with an underscore are Gia's own. Every other name that is not listed here is free for your fields and methods, including short ones like `this.w`.

- **`element`**: The root DOM element that this component instance is attached to.
- **`ref`**: Child DOM references matching `data-ref="name"`. The declared schema decides the shape: `this.ref = { name: null }` gives a single element, `{ name: [] }` an array, and `{}` collects every ref as an array.
- **`getRef(refName, [prefixed])`**: Returns the CSS selector for a ref, not an element: `getRef("item")` is `[data-ref="item"]`, and `getRef("item", true)` is `[data-ref="ComponentName:item"]`. Use it with `this.find()`, `this.findAll()`, or `this.delegate()`. The selector itself also matches refs inside nested components; `this.ref` doesn't.
- **`updateRefs()`**: Re-scans and refreshes `this.ref` targets inside `this.element` (useful after dynamic DOM / innerHTML updates). With `autoBindActions` enabled, it also binds new `data-action` elements and releases removed ones. Works with a declared ref schema and with auto-discovered refs (`this.ref = {}`); elements that were removed from the DOM are dropped.
- **`options`**: Parsed configuration options passed via `data-options='{...}'` or individual `data-[key]` HTML attributes, automatically merged with constructor defaults.
- **`signal`**: Lazily instantiated native `AbortSignal` that automatically aborts on component destruction, with an `AbortError` as its reason. Pass it to `fetch()` and other async APIs, or to `addEventListener(..., { signal: this.signal })`; for event listeners, `listen()` is cheaper.
- **`isMounted`**: Read-only boolean property indicating whether the component is currently mounted in the DOM.
- **`state`**: The current state object. Treat it as read-only and change it with `setState()`; mutating it directly triggers no update.
- **`setState(changes)`**: Batches state modifications and queues a DOM re-render in the next animation frame. Accepts an object or functional updater `(prevState) => ({ ... })`.
- **`stateChange(stateChanges)`**: Lifecycle hook called automatically after a batched `setState()` re-render, receiving an object with the changed properties. Every call gets a new object, so you can still read it later, for example in a callback.
- **`mount()`**: Lifecycle hook invoked after DOM refs, options, and actions are bound. Can optionally return a teardown/cleanup function.
- **`unmount()`**: Lifecycle hook invoked when the component is destroyed.
- **`measure(callback)`** / **`mutate(callback)`**: Schedule a DOM read or write like the global functions, with the component as `this`. Skipped when the component is destroyed before the frame runs. Return a task for `clear()`. A component may define its own method with one of these names, which then replaces the helper.
- **`listen([target], event, handler, [options])`**: Binds an event listener to `target` (defaults to `this.element`) that is removed automatically on unmount. Takes the options of `addEventListener()`, including a `signal` of your own. Returns an unlisten function.
- **`delegate(selector, event, handler, [options])`**: Scoped event delegation on `this.element` with automatic cleanup on unmount, containment checks, and `{ once: true }` support. Returns an unlisten function.
- **`find(selector)`**: Scoped query selector on `this.element` returning a single `Element | null`.
- **`findAll(selector)`**: Scoped query selector on `this.element` returning a standard `Element[]` array.
- **`toggleClass([target], className, [condition])`**: Toggles class(es) on `this.element` or a child target/selector.
- **`addClass([target], className)`**: Adds class(es) to `this.element` or a child target/selector.
- **`removeClass([target], className)`**: Removes class(es) from `this.element` or a child target/selector.
- **`observeIntersection(element, callback, [options])`** / **`unobserveIntersection(element, [callback])`**: Subscribes/unsubscribes to a shared IntersectionObserver pool. Supports `{ once: true }` for one-shot auto-unobserving.
- **`observeResize(element, callback)`** / **`unobserveResize(element, [callback])`**: Subscribes/unsubscribes to a shared ResizeObserver pool.
- **`observeScroll(callback)`** / **`unobserveScroll(callback)`**: Subscribes/unsubscribes to a centralized, frame-rate synced window scroll listener (seamlessly hooking into Lenis if present).
- **`observeWindowResize(callback)`** / **`unobserveWindowResize(callback)`**: Subscribes/unsubscribes to a centralized window resize listener.
- **`observeMediaQuery(query, callback)`** / **`unobserveMediaQuery(query, [callback])`**: Subscribes/unsubscribes to a centralized media query listener. Fires immediately with current match state and cleans up on unmount. Returns an unobserve function.
- **`emit(event, [data])`**: Emits an event on the global EventBus.
- **`on(event, handler, [options])`**: Subscribes to the global EventBus until the component unmounts. Returns a function that unsubscribes earlier, like `listen()` and `delegate()`.
- **`channel(namespace)`**: Returns a scoped EventBus channel `{ emit, on, once, off }` whose listeners automatically detach on unmount.
- **`loadScript(scriptId, globalVarName)`**: Concurrent-safe, cached dynamic script loader. Accepts a tag ID (also tried with WordPress' `-js` suffix) or a URL.
- **`loadStyle(styleId)`**: Concurrent-safe, cached dynamic stylesheet loader. Accepts a tag ID (also tried with WordPress' `-css` suffix) or a URL.

---

## Performance Optimizations

To run smooth animations at the full refresh rate of the display, even on low-end mobile devices, this fork implements several optimizations designed to eliminate garbage collection (GC) pauses and prevent layout thrashing:

- **Closure Avoidance**: Dispatching scroll, resize, intersection, and event bus callbacks creates no functions; the shared handlers are set up once.
- **Reused Payloads**: High-frequency event payloads (like window scroll position and resize dimensions) are allocated once and updated in-place.
- **Iterator Suppression**: Replaced `.forEach()`, `.map()`, `.filter()`, and `for...of` iterators with classic `for` loops in most hot code paths, avoiding short-lived iterator objects.
- **Empty Object Checks**: Uses fast-failing `for...in` loops instead of instantiating temporary arrays via `Object.keys()`.
- **Reference Disconnection**: The `unmount` phase clears references on both Javascript classes and DOM elements, preventing memory leaks and allowing prompt Garbage Collection.
- **Listeners Without a Signal**: `listen()`, `delegate()`, `on()` and `data-action` keep their own list of what to undo instead of registering each listener with an `AbortSignal`, which browsers make several times as expensive to add and to remove. Destroying a component costs the same no matter how many components listen for the same event bus event.
- **Compiled While Loading**: The built files start with the `//# allFunctionsCalledOnLoad` compile hint. Chromium-based browsers (136+) then compile Gia on a background thread while the file loads instead of on the main thread when each function is first called, which takes about a third off the script time of loading Gia and mounting a page's components. Other browsers ignore the comment, and so does a bundler that inlines Gia into your own bundle.
- **Shared Native Observers**: Every `data-mount="visible"` element shares one `IntersectionObserver`, and component observers are pooled by options (see [Centralized Observers](#centralized-observers)).

---

## Interactive Examples

The [Live Demo](https://alexander-neumann-webdesign.github.io/gia/demo/) shows every example next to controls for all of its options. A change is visible in the preview at once, and the HTML, PHP and SCSS are rewritten with it, ready to be copied.

Every example consists of files that can be used as they are:

| File | Content |
| ---- | ------- |
| `examples/<Name>.js` | The component. The demo also offers it as an ES module for bundlers. |
| `examples/<Name>.scss` | Its styles. Buttons (`.btn`), form fields and type come from the site. The colours are custom properties with a fallback, listed at the top of the file. |
| `examples/<Name>.php` | A template part for WordPress, with its arguments described at the top. |

The examples work with the Full and the Mini build.

<details>
<summary>Working on the examples and the demo</summary>

The demo is generated from the files above, so what it shows can't differ from what is copied. `demo/src/components/<Name>.mjs` adds the markup of the preview, the presets, and a description of every option, attribute and custom property.

- `npm run dev` serves the demo and builds it again whenever one of these files changes.
- `npm run build:demo` builds it once. Commit the result: a test fails if `demo/` is older than its sources, or if an option is described with another default than the component has.
- For a new example, add the four files and its name to `demo/src/categories.mjs`.

</details>

### Navigation & Layout

- **[Header](examples/Header.js)**: A scroll-aware site header caching layout dimensions to apply CSS transforms via `requestAnimationFrame` without layout thrashing.
- **[OffCanvasMenu](examples/OffCanvasMenu.js)**: A slide-out navigation menu demonstrating state-based class toggling, inert trapping for accessibility, and click-outside handling. Fades instead of sliding if the visitor prefers reduced motion.

### Accordions & Tabs

- **[Accordion](examples/Accordion.js)**: Semantic, accessible accordion utilizing `<details>`/`<summary>`. Manages state to auto-close sibling panels and syncs with the URL hash. Opens and closes without an animation if the visitor prefers reduced motion.
- **[Tabs](examples/Tabs.js)**: A modern tabbed interface powered by the View Transitions API for seamless cross-fading and sliding animations. Handles ARIA attributes and URL syncing automatically.

### Overlays & Notifications

`BottomSheet`, `LightboxGallery`, `Modal` and `OffCanvasMenu` can be opened on top of each other: Escape closes only the one on top, and the page behind them stays locked until the last one is closed.

- **[BottomSheet](examples/BottomSheet.js)**: A highly interactive, touch-friendly bottom sheet (drawer) inspired by [Vaul](https://github.com/emilkowalski/vaul). It features responsive CSS variable-driven physics, a "mid-air catch" gesture engine, focus-trapping for WCAG accessibility, and full compatibility with Lenis smooth scrolling. If the visitor prefers reduced motion, it fades instead of sliding, and the page behind it isn't scaled.
- **[Modal](examples/Modal.js)**: An accessible dialog leveraging the native `<dialog>` element. Supports complex triggering, click-outside logic, and URL hash syncing. Only fades if the visitor prefers reduced motion.
- **[Toaster](examples/Toaster.js)**: A highly optimized, [Sonner-inspired](https://github.com/emilkowalski/sonner) toast notification system featuring physics-based swipe-to-dismiss gestures, dynamic hover expansion, smooth height recalculation, and comprehensive WCAG accessibility. If the visitor prefers reduced motion, toasts only fade in and out.

### Mouse & Interaction

- **[CustomCursor](examples/CustomCursor.js)**: A performant custom cursor replacement featuring frame-rate independent exponential smoothing for magnetic snapping and morphing.
- **[Magnetic](examples/Magnetic.js)**: A physical "magnetic pull" effect for interactive elements that uses dual-layer parallax and recalculates spring physics dynamically. Stays in its place if the visitor prefers reduced motion.
- **[Tooltip](examples/Tooltip.js)**: A robust tooltip component asynchronously importing the Floating UI library via `require()` for collision-aware positioning.
- **[TooltipNative](examples/TooltipNative.js)**: A tooltip without a library, placed by the Popover API and CSS anchor positioning. Browsers without them get the same from a few lines of JavaScript. In a group, one tooltip moves from element to element.

### UI Elements

- **[ClipboardCopy](examples/ClipboardCopy.js)**: A utility component that copies text to the clipboard and provides temporary UI feedback based on state transitions.
- **[CountUp](examples/CountUp.js)**: An auto-parsing counting animation that triggers when scrolled into view, optimized for zero garbage collection during its loop. Also reads and writes other number formats (`1.234,56`) with its `separator` and `decimal` options.
- **[ThemeToggle](examples/ThemeToggle.js)**: A dark/light mode toggle switch interacting with `localStorage` and mutating global document state.
- **[QRCode](examples/QRCode.js)**: A dynamic QR code generator that asynchronously loads dependencies to render customizable, reactive QR codes based on element attributes.

### Media & Galleries

- **[ImageComparison](examples/ImageComparison.js)**: A responsive, fluid before/after comparison component utilizing CSS Grid stacking and a visually hidden range slider to dynamically adjust a `clip-path` mask via CSS variables.
- **[ImageHolder](examples/ImageHolder.js)**: A highly optimized image component providing smooth parallax, viewport entrance tracking, and dynamic `sizes` calculations. The parallax runs on a [scroll timeline](https://developer.mozilla.org/en-US/docs/Web/API/ScrollTimeline), so the image moves in the same frame as the page even while scripts are busy; browsers without it use scroll events. Without parallax if the visitor prefers reduced motion.
- **[LightboxGallery](examples/LightboxGallery.js)**: A fully-featured gallery demonstrating dynamic script loading: the PhotoSwipe library is only pulled in once the mouse, a finger or the keyboard focus gets to the gallery.
- **[Slider](examples/Slider.js)**: A swipeable, touch-friendly content slider demonstrating advanced pointer event handling and batched hardware-accelerated CSS transforms.
- **[VideoHolder](examples/VideoHolder.js)**: A highly optimized, lightweight background video player acting as a rich GIF replacement. Uses IntersectionObserver to pause when out of view to save CPU/GPU. If the visitor prefers reduced motion, only its button starts the video.
- **[VideoPlayer](examples/VideoPlayer.js)**: A custom-styled video player featuring an animated expandable volume slider, scrubbable timeline, and IntersectionObserver logic that automatically pauses playback when out of view. Doesn't autoplay if the visitor prefers reduced motion.

### Scroll & Visual Effects

- **[Marquee](examples/Marquee.js)**: An infinite-scrolling marquee that automatically clones elements. At a constant speed the browser animates it without any JavaScript; `requestAnimationFrame` only takes over while a drag, hover, scroll or mouse movement changes the speed.
- **[Reveal](examples/Reveal.js)**: A stagger-ready scroll-reveal component leveraging the globally shared Intersection Observer to handle hundreds of elements without memory leaks. If the visitor prefers reduced motion, everything is revealed from the start.
- **[ScrollEffect](examples/ScrollEffect.js)**: A versatile scroll tracking component that maps viewport scroll progress to CSS variables, enabling complex animations like staggered grids and sticky stacked cards. Set `reducedMotionProgress` (e.g. `0.5`) to hold the progress there if the visitor prefers reduced motion.
- **[SplitText](examples/SplitText.js)**: A specialized typography component that intelligently divides text into lines, words, and characters using the native `Intl.Segmenter` API. Screen readers get the text in one piece, with its links. Leaves the text in one piece for everyone if the visitor prefers reduced motion.
- **[TextFit](examples/TextFit.js)**: A typography utility integrating the `fitty` library to seamlessly scale text to fit its container perfectly.

### Forms & Selection

- **[Form](examples/Form.js)**: An AJAX-powered form component with built-in HTML5 validation handling, animated loading spinners, and state-driven success/error messaging.
- **[MultiStepForm](examples/MultiStepForm.js)**: A robust multi-step form manager coordinating validation, step indicators, and smooth back/forward navigation.
- **[MultipleSelect](examples/MultipleSelect.js)**: A wrapper for `multiple-select-vanilla` dynamically loading its dependencies and exposing standard value getters/setters.
- **[RangeSlider](examples/RangeSlider.js)**: A flexible range slider wrapping the `noUiSlider` library, implementing two-way data binding with native hidden inputs. Like a native range input, they send `input` while a handle moves and `change` once it is released.
- **[UploadField](examples/UploadField.js)**: An accessible, drag-and-drop file upload field supporting multiple files, custom labels, and comprehensive keyboard interaction. Dropped files have to match the `accept` attribute too; the others are named in a message.

### Complex Interactivity

- **[FilterableList](examples/FilterableList.js)**: A filtering and sorting component synchronizing state with URL parameters and utilizing the modern View Transitions API.
- **[FilterableListClassic](examples/FilterableListClassic.js)**: A filtering and sorting component using native DOM manipulations without the View Transitions API, ideal for legacy browser support.
- **[FilterableListGSAP](examples/FilterableListGSAP.js)**: A filtering and sorting component utilizing GSAP's Flip plugin for complex, hardware-accelerated grid reordering animations.
- **[MapLibreMap](examples/MapLibreMap.js)**: An interactive WebGL map component loading maplibre-gl asynchronously. Features dynamic marker plotting from live Google Sheets CSV data, interactive popups, and custom map layers.
- **[OpenStreetMap](examples/OpenStreetMap.js)**: A Leaflet-based interactive map component asynchronously loading dependencies to plot markers dynamically.
- **[MatterPhysicsBackground](examples/MatterPhysicsBackground.js)**: An interactive physics-based canvas utilizing Matter.js, including automatic pausing via IntersectionObserver to save CPU. It advances by the time that has passed, so it runs at the same speed at every refresh rate.
- **[PongGame](examples/PongGame.js)**: A complete, playable Pong game running a custom loop within `requestAnimationFrame`, demonstrating canvas drawing and input handling.
- **[TodoApp](examples/TodoApp.js)**: A fully-featured todo application highlighting complex state arrays, local storage syncing, and accessible ARIA live regions.

---

## Integration with Swup

Gia integrates perfectly with page transition libraries like [Swup](https://swup.js.org/).

### Setup elegant listeners to mount and destroy components on page transitions:

```javascript
import { loadComponents, removeComponents } from "gia";
import Swup from "swup";
import components from "./components"; // Your component registry

const containerSelector = "#swup-container";
const swup = new Swup({ containers: [containerSelector] });

// Helper functions scoped to the current main container
const mount = () => loadComponents(components, document.querySelector(containerSelector));
const unmount = () => removeComponents(document.querySelector(containerSelector));

// Initial page load
mount();

// Hook into Swup's lifecycle events
swup.hooks.before("content:replace", unmount);
swup.hooks.on("content:replace", mount);
```

---

## Integration with Lenis

Gia automatically detects and hooks into [Lenis](https://lenis.studiofreight.com/) if it is available globally. Assign your instance to `window.lenis` before the first component calls `observeScroll()`: Gia checks for it only when the first scroll callback is registered.

By default, calling `this.observeScroll(callback)` in your components attaches a passive event listener to the native `window` scroll event. However, native scroll events can trigger out of sync with the browser's paint cycle, causing jittery parallax or animation effects.

When Gia detects Lenis, it does the heavy lifting for you:
1. It overrides the native scroll listener and uses `lenis.on('scroll')`.
2. It synchronizes all of your component `observeScroll` callbacks perfectly with Lenis's internal `requestAnimationFrame` loop.
3. It automatically calculates and provides both the smooth scroll position and instantaneous scroll velocity to your components:

```javascript
class ParallaxHero extends Component {
	mount() {
		this.observeScroll(({ scroll, velocity }) => {
			// Perfectly synced with the rendering frame!
			this.element.style.transform = `translateY(${scroll * 0.5}px) skewY(${velocity * 0.05}deg)`;
		});
	}
}
```

---

## License

Gia is open-source software licensed under the [MIT License](LICENSE).

---

_Maintained and optimized by [Alexander Neumann](https://www.alexanderneumann.at)._
