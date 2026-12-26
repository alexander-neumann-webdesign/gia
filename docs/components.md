# Components

A component is a class that belongs to one element. Gia creates an instance for the element, mounts it, and destroys it again.

```javascript
class Clock extends Component {
	constructor(element) {
		super(element);
		this.ref = { time: null };
		this.options = { locale: "en" };
	}

	mount() {
		this.tick();
		const timer = setInterval(this.tick, 1000);
		return () => clearInterval(timer);
	}

	tick() {
		this.ref.time.textContent = new Date().toLocaleTimeString(this.options.locale);
	}
}
```

## Lifecycle

```mermaid
graph TD
    A["loadComponents()"] --> B["constructor(element)"]
    B --> C["require(), only with Component"]
    C --> D["mount()"]
    D --> E["stateChange(changes), after every setState()"]
    E --> E
    D --> F["unmount()"]
    E --> F
```

| Step | What belongs there |
| --- | --- |
| `constructor(element)` | Call `super(element)`, then set `this.ref`, `this.options` and the first state. |
| `require()` | Load libraries. `mount()` waits for the returned promise. See [Loading libraries](loading.md). |
| `mount()` | Add listeners and observers, start libraries. May return a function that cleans up. |
| `stateChange(changes)` | Update the DOM after `setState()`. Never called before `mount()`. See [State](state.md). |
| `unmount()` | Undo what Gia can't know about, e.g. `slider.destroy()`. |

### Component or BaseComponent

| | `Component` | `BaseComponent` |
| --- | --- | --- |
| Has `require()` | Yes | No |
| `mount()` runs | A moment later, even if you don't write a `require()`. Without one, that is still before the next frame | At once, before `loadComponents()` or `createInstance()` returns |
| Builds | Full and Mini | All |

Use `Component` unless you need one of the two differences.

### Cleaning up

These end with the component by themselves:

- listeners of `this.listen()`, `this.delegate()` and `data-action`
- subscriptions of `this.on()` and `this.channel()`
- everything started with `this.observe…()`
- tasks of `this.measure()` and `this.mutate()` that haven't run yet
- `this.signal`, and with it a `fetch()` that uses it

For everything else, return a function from `mount()` or write `unmount()`. Both exist so that you can choose: the function can use the variables of `mount()`, and it runs first.

At that time the listeners are already gone and `this.isMounted` is `false`, but `this.element` and `this.ref` still work. Afterwards both are `null`, so check `this.isMounted` in callbacks that may come later:

```javascript
class TileMap extends Component {
	mount() {
		loadTiles().then((tiles) => {
			if (this.isMounted) this.ref.canvas.append(tiles);
		});
	}
}
```

### When a component is destroyed

- `removeComponents(container)` destroys all components in a container, `destroyInstance(element)` a single one.
- With [automatic mounting](mounting.md#mount-automatically), a component is destroyed when its element leaves the page.

> [!IMPORTANT]
> Without automatic mounting, Gia doesn't notice when you remove an element. Call `removeComponents()` before you replace HTML, otherwise `unmount()` never runs and listeners on `window` stay.

## Methods are bound

`this` is always the component in your methods, so you can pass them on directly:

```javascript
this.listen(window, "keydown", this.handleKey);
```

Methods whose name starts with an underscore are the exception. They aren't bound: use `(event) => this._handleKey(event)`.

## Names

Names of Gia's own methods can't be used twice. A method called `find()` or `on()` in your class replaces the one of Gia, and Gia doesn't warn you. The [API reference](api.md#component) lists them all. `measure()` and `mutate()` may be replaced safely, because Gia never calls them itself.

Private names of Gia start with an underscore. In the built files they are `_name`, `_load`, `_destroy`, everything with `_gia`, and names of one or two characters like `_0`. Other names with an underscore are free, and the examples use them for private methods.

## Reach another component

```javascript
import { getComponentFromElement } from "gia";

const modal = getComponentFromElement("my-modal"); // an ID, a selector or an element
modal?.setState({ isOpen: true });
```

For a child component, put a ref on its root element: `getComponentFromElement(this.ref.child)`. All constructors run before the first `mount()`, so `mount()` finds the other components of the same `loadComponents()` call. They aren't necessarily mounted yet.

To send something to components you don't know, use the [event bus](event-bus.md).

## Inherit from a component

```javascript
class Dropdown extends Component {
	constructor(element) {
		super(element);
		this.options = { closeOnEscape: true, align: "left" };
	}
}

class UserMenu extends Dropdown {
	constructor(element) {
		super(element);
		this.options = { align: "right" }; // closeOnEscape stays
	}
}
```

Setting `this.options` a second time adds to the first. `this.ref` is replaced: name all refs again.

## Errors

An error in a constructor, `require()`, `mount()`, `stateChange()`, `unmount()` or an observer callback is logged, and all other components go on.

- If the constructor fails, there is no instance, and the next `loadComponents()` tries again.
- If `require()` fails, `mount()` doesn't run.
- If `mount()` fails, the component still counts as mounted, so `unmount()` runs later and has to cope with half of the work.
- In an `async mount()`, errors are yours. Gia doesn't wait for the promise.
