# Common mistakes

Most of these don't cause an error message. The component just doesn't do what you expect.

## Installing the wrong package

`npm install gia` installs the original framework, not this one. The right command is in [Getting started](getting-started.md#install).

## Class fields for ref or options

```javascript
// Wrong: this.ref.button is null, and data-speed is ignored
class Slider extends Component {
	ref = { button: null };
	options = { speed: 300 };
}

// Right
class Slider extends Component {
	constructor(element) {
		super(element);
		this.ref = { button: null };
		this.options = { speed: 300 };
	}
}
```

Gia looks up the elements and attributes when `this.ref` and `this.options` are set. A class field creates a new property instead, and Gia isn't asked. The same is true for `state = { … }`: use `setState()` in the constructor.

## Passing on methods with an underscore

```javascript
this.listen("click", this._open); // Wrong: `this` is the element
this.listen("click", () => this._open()); // Right
this.listen("click", this.open); // Right: other methods are bound
```

## Using a name of Gia

A method called `find()`, `on()`, `emit()`, `listen()`, `delegate()`, `channel()` or `require()` replaces the one of Gia. Check the [list](api.md#component) if your method has a short name.

## Changing an array instead of replacing it

```javascript
// Wrong: it is still the same array, so stateChange() isn't called
this.state.items.push(item);
this.setState({ items: this.state.items });

// Right
this.setState({ items: [...this.state.items, item] });
```

## Expecting the DOM to follow the state

Gia has no templates. `setState()` changes the state, writes simple values into `data-*` attributes, and calls `stateChange()`. Everything else is up to [`stateChange()`](state.md#statechange) and CSS.

## Reading the DOM right after setState()

`this.state` changes at once, but the attributes and `stateChange()` follow in the next frame.

```javascript
this.setState({ isOpen: true });
this.element.dataset.isOpen; // still the old value
```

## Using a component right after creating it

```javascript
const modal = createInstance(element, "Modal", Modal);
modal.isMounted; // false
```

A `Component` waits for its `require()`, even if it has none. Only a `BaseComponent` is mounted at once.

## A cleanup function from an async mount()

```javascript
// Wrong: Gia gets a promise instead of the function
async mount() {
	this.data = await load();
	const timer = setInterval(this.update, 1000);
	return () => clearInterval(timer);
}

// Right
async mount() {
	this.data = await load();
	if (this.isMounted) this.timer = setInterval(this.update, 1000);
}

unmount() {
	clearInterval(this.timer);
}
```

After an `await`, the component may be gone, so check `this.isMounted`. `listen()`, `on()`, `setState()` and the observers do nothing by themselves then.

## Nested options

`data-options='{"pagination": {"clickable": true}}'` replaces the whole object `pagination` of the defaults. See [Options](options.md#json).

## Options without a default

`data-speed="500"` is only read if the component has a default for `speed`. If there is none that makes sense, write `speed: null`.

## Class names in production

It works in development, but after `npm run build` nothing happens: the bundler has renamed the class. Use `register(Slider, { name: "Slider" })`. Gia logs an error if a name looks shortened, and `Constructor "Slider" not found.` for the element.

## data-action does nothing

It needs Full and `config.set("autoBindActions", true)` before the components are mounted.

## Removing elements without telling Gia

`element.remove()` or `innerHTML = …` don't destroy the components inside, unless [automatic mounting](mounting.md#mount-automatically) is on. Call `removeComponents(container)` first.

## Passing a selector instead of an element

```javascript
removeComponents("#main"); // Wrong: nothing is destroyed, and there is no warning
removeComponents(document.querySelector("#main")); // Right
```

The same is true for `loadComponents()`. Only `getComponentFromElement()` and `destroyInstance()` take a selector.

## Refs that stay empty

- The element is in a nested component. It needs the [prefix](refs.md#refs-and-nested-components).
- The element was added later. Call `this.updateRefs()`.
- The name in `data-ref` isn't in `this.ref`.

## Observing an element that is missing

`listen()` ignores `null`, but `observeResize()` and `observeIntersection()` throw an error, and the rest of `mount()` doesn't run. Check optional refs first: `if (this.ref.image) this.observeResize(this.ref.image, this.handleSize)`.

## Keeping what an observer passes

```javascript
this.observeScroll((payload) => (this.last = payload)); // Wrong: the object changes with every call
this.observeScroll(({ scroll }) => (this.last = scroll)); // Right
```
