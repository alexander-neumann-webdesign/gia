# State

State is what changes while a component lives. Change it with `setState()`, and update the DOM in `stateChange()`.

```javascript
class Tabs extends Component {
	constructor(element) {
		super(element);
		this.ref = { tab: [], panel: [] };
		this.setState({ active: 0 });
	}

	mount() {
		this.ref.tab.forEach((tab, i) => this.listen(tab, "click", () => this.setState({ active: i })));
	}

	stateChange(changes) {
		if ("active" in changes) {
			this.ref.panel.forEach((panel, i) => (panel.hidden = i !== changes.active));
		}
	}
}
```

## setState()

- `this.state` has the new values at once. You can read them in the next line.
- `stateChange()` is called once in the next frame, with everything that has changed until then.
- Only changes count. The same value again, or a change and back within one frame, does nothing.
- A function also works: `this.setState((state) => ({ count: state.count + 1 }))`. It is the same as reading `this.state`, because there are no outdated copies of the state.

> [!IMPORTANT]
> Values are compared with `Object.is()`. Pushing to an array and setting it again changes nothing, because it is still the same array. Set a new one: `this.setState({ items: [...this.state.items, item] })`.

Don't change `this.state` directly. Nobody is told about it.

## stateChange()

- `changes` only has the keys that have changed. Check with `"key" in changes`, because a new value may be `false`, `0` or `null`.
- It is never called before `mount()`. State from the constructor arrives in the first frame after it, so the first rendering needs no code of its own. It also replaces what the server has rendered: leave a value out of the first state if the markup already shows it.
- It runs together with the [`mutate()`](scheduling.md) tasks of all components. Write to the DOM here, and read sizes in `measure()`.
- `setState()` in `stateChange()` leads to another call in the next frame.
- Browsers pause frames in background tabs, and `stateChange()` waits with them.

Gia renders nothing by itself. If an element has to follow the state, `stateChange()` or CSS has to do it.

## State in the markup

Strings, numbers and booleans are also written to the root element, right before `stateChange()`:

| State | Attribute |
| --- | --- |
| `isOpen: true` | `data-is-open="true"` |
| `status: "loading"` | `data-status="loading"` |
| `status: null`, after a string | removed |
| `items: […]` | none: arrays and objects aren't written |

So CSS can do the rest:

```css
[data-component="Sidebar"] {
	transform: translateX(-100%);
	transition: transform 0.3s ease;
}

[data-component="Sidebar"][data-is-open="true"] {
	transform: none;
}
```

- To avoid a jump while the page loads, let the server send the attribute with its first value.
- When the component is destroyed, the attributes get back the value they had in the markup.
- `component`, `ref`, `options`, `action` and `mount` are never written, because Gia reads these attributes itself.
- Nano doesn't write attributes. Set the ones you need in `stateChange()`.
