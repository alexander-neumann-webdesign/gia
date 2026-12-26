# TypeScript

Types are part of the package, for all three builds. `Component` and `BaseComponent` take the types of state, options and refs:

```typescript
import { Component, loadComponents, register } from "gia";

interface State {
	count: number;
}

interface Options {
	step: number;
}

interface Refs {
	display: HTMLOutputElement | null;
	increase: HTMLButtonElement | null;
}

export default class Counter extends Component<State, Options, Refs> {
	constructor(element: Element, options?: Partial<Options>) {
		super(element, options);
		this.ref = { display: null, increase: null };
		this.options = { step: 1 };
		this.setState({ count: 0 });
	}

	mount() {
		this.listen(this.ref.increase, "click", () => {
			this.setState({ count: this.state.count + this.options.step });
		});

		// The type of the event follows from its name
		this.listen("keydown", (event) => {
			if (event.key === "Escape") this.setState({ count: 0 });
		});
	}

	stateChange(changes: Partial<State>) {
		if (changes.count !== undefined && this.ref.display) {
			this.ref.display.textContent = String(changes.count);
		}
	}
}

register(Counter, { name: "Counter" });
loadComponents();
```

- Set `ref` and `options` in the constructor. Class fields such as `ref = { … }` [don't work](common-mistakes.md#class-fields-for-ref-or-options), and TypeScript doesn't notice.
- `this.ref` is typed as you declare it. Gia can't check that an element is really there or has that type, so declare single refs with `| null`.
- Custom events are a plain `Event` in `listen()` and `delegate()`. Say what they are: `(event: CustomEvent<Item>) => …`.
- `delegate()` gets the type of the element from its handler: `this.delegate(".btn", "click", (event, button: HTMLButtonElement) => …)`.
- `getComponentFromElement<Modal>("my-modal")` returns `Modal | null`.
- With a script tag, `window.gia` and the global `gia` are typed too. In files with `import` or `export`, the global needs the compiler option `allowUmdGlobalAccess`.
