# Getting started

Install Gia and write a first component.

## Install

Gia is installed from GitHub. It isn't published on npm.

> [!WARNING]
> `npm install gia` installs a different package: the original framework by giantcz that this one is a fork of. It has neither `register()` nor `listen()`, nor the observers, nor most of the rest that is described here.

### With a bundler

```bash
npm install github:alexander-neumann-webdesign/gia
```

The package is called `gia` in your code. Types are included.

```javascript
import { Component, loadComponents, register } from "gia";
```

There are no version tags. `package-lock.json` keeps the exact commit, and running the command again installs the latest one.

### With a script tag

Copy one of the UMD files from [`dist/`](https://github.com/alexander-neumann-webdesign/gia/tree/master/dist) to your site. Everything is in the global `gia`.

```html
<script src="/js/gia.full.umd.js"></script>
```

There are three builds of different size. Full has everything and is what these pages assume, unless they say otherwise. [Builds](builds.md) compares them.

The bundles are compiled to ES2020 and contain no polyfills.

## Write a component

Start with the HTML. `data-component` names the component, and `data-ref` marks the elements it needs.

```html
<div data-component="Counter" data-step="5">
	<button type="button" data-ref="decrease" aria-label="Decrease">−</button>
	<output data-ref="display">0</output>
	<button type="button" data-ref="increase" aria-label="Increase">+</button>
</div>
```

Then the class:

```javascript
import { Component, loadComponents, register } from "gia";

class Counter extends Component {
	constructor(element) {
		super(element);

		// The elements to find: null for one, [] for several
		this.ref = { display: null, increase: null, decrease: null };
		// The defaults. data-step="5" in the markup replaces this one
		this.options = { step: 1 };
		this.setState({ count: 0 });
	}

	mount() {
		// Removed again when the component is destroyed
		this.listen(this.ref.increase, "click", () => this.add(this.options.step));
		this.listen(this.ref.decrease, "click", () => this.add(-this.options.step));
	}

	add(amount) {
		this.setState({ count: this.state.count + amount });
	}

	// Called in the next frame after setState(), with what has changed
	stateChange(changes) {
		if ("count" in changes) this.ref.display.textContent = changes.count;
	}
}

register(Counter, { name: "Counter" });
loadComponents();
```

`loadComponents()` finds every element with a `data-component` attribute and mounts the component of that name.

With a script tag, the same code uses the global: `class Counter extends gia.Component`, `gia.register(Counter)` and `gia.loadComponents()`.

## Style by state

Gia writes state into `data-*` attributes of the root element, here `data-count="5"`. Many components need no other DOM code than that:

```css
[data-component="Menu"][data-is-open="true"] {
	transform: none;
}
```

[State](state.md#state-in-the-markup) has the details.

## Next

- [Components](components.md) explains the lifecycle.
- [Common mistakes](common-mistakes.md) takes five minutes and saves a few hours.
- [Examples](examples/readme.md) has 39 finished components to copy.
