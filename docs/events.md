# Events

Listeners that end with their component.

## listen()

```javascript
mount() {
	this.listen(this.ref.button, "click", this.handleClick);
	this.listen(window, "keydown", this.handleKey);
	this.listen("pointerenter", this.handleEnter); // on the root element
}
```

- Takes the options of `addEventListener()`: `this.listen(window, "scroll", this.handleScroll, { passive: true })`.
- Returns a function that removes the listener earlier.
- Does nothing if the element is `null`.

For scrolling and the size of the window, use the shared [observers](observers.md) instead.

## delegate()

One listener on the root element for many elements, also for those that are added later:

```javascript
class TodoList extends Component {
	mount() {
		this.delegate(".delete", "click", (event, button) => {
			button.closest("li").remove();
		});
	}
}
```

The handler gets the event and the element that matches the selector, which is also in `event.delegateTarget`. The rest is like `listen()`. Instead of a function you can pass the name of a method.

Events that don't bubble, such as `focus` and `mouseenter`, don't arrive. Use `focusin`, or pass `{ capture: true }`.

## Close on a click outside

A menu that also closes with Escape:

```javascript
class Dropdown extends Component {
	constructor(element) {
		super(element);
		this.ref = { button: null };
		this.setState({ isOpen: false });
	}

	mount() {
		this.listen(this.ref.button, "click", () => this.setState({ isOpen: !this.state.isOpen }));
		this.listen(document, "click", (event) => {
			if (!this.element.contains(event.target)) this.setState({ isOpen: false });
		});
		this.listen(document, "keydown", (event) => {
			if (event.key === "Escape") this.setState({ isOpen: false });
		});
	}

	stateChange() {
		this.ref.button.setAttribute("aria-expanded", this.state.isOpen);
	}
}
```

## Listeners in the markup

With Full, listeners can be written into the HTML. Switch it on once, before you mount:

```javascript
import { config } from "gia";

config.set("autoBindActions", true);
```

```html
<form data-component="Search" data-action="submit.prevent->search">
	<input name="q" data-action="input.debounce.300->suggest keydown.esc->clear">
</form>
```

An action is the event, its modifiers, `->` and the name of a method. Separate several with spaces. `event:method` works as well.

| Modifier | Effect |
| --- | --- |
| `.prevent` | Calls `event.preventDefault()` |
| `.stop` | Calls `event.stopPropagation()` |
| `.once` | Only the first time |
| `.self` | Only if the event comes from the element itself, not from one inside it |
| `.outside` | Only if the event happens outside of the element, e.g. to close a menu |
| `.enter`, `.esc`, `.space`, `.tab`, `.up`, `.down`, `.left`, `.right` | Only for this key. `.escape` and `.arrow-up` etc. work too |
| `.debounce`, `.debounce.300` | Waits until there was no event for 200 ms, or the given time |
| `.throttle`, `.throttle.150` | At most once every 100 ms, or the given time |
| `.passive`, `.capture` | The options of `addEventListener()` |

- The order doesn't matter: `.debounce` and `.throttle` come last. `submit.prevent.debounce` prevents every submit at once.
- Methods that start with an underscore, and those of Gia itself, can't be called from the markup.
- An action belongs to the closest component, like a [ref](refs.md#refs-and-nested-components). An action on the root element of a nested component belongs to that component.
- After you have changed the markup, call `this.updateRefs()`. With [automatic mounting](mounting.md#mount-automatically) this isn't necessary.
- Changing the attribute of an element that is already bound has no effect.

Mini and Nano ignore `data-action`. The examples don't use it, so they work with Mini too.

## this.signal

An `AbortSignal` that aborts when the component is destroyed. It is meant for `fetch()` and everything else that takes a signal:

```javascript
class Product extends Component {
	async mount() {
		try {
			const response = await fetch(`/api/products/${this.element.dataset.id}`, { signal: this.signal });
			this.setState({ product: await response.json() });
		} catch (error) {
			if (error.name !== "AbortError") console.error(error);
		}
	}
}
```

For listeners, `this.listen()` is better: browsers take several times as long to add and remove a listener with a signal.
