# Mounting

`loadComponents()` connects the classes with the markup.

```javascript
loadComponents(); // every registered component on the page
loadComponents(container); // only inside this element, and the element itself
loadComponents({ Header, Slider }); // only these classes, without registering them
loadComponents({ Header, Slider }, container);
```

- It can be called again at any time. Elements that have their component already are left alone.
- While the page is still loading, `loadComponents()` waits for `DOMContentLoaded`, so it also works in the `<head>`.
- `container` is an element, not a selector. If it is `null`, nothing is mounted, and a warning is logged.
- For a name without a class, Gia logs `Constructor "…" not found.`

## Register components

```javascript
import { register } from "gia";

register(Slider, { name: "Slider" });
```

> [!IMPORTANT]
> Without `name`, Gia uses the name of the class. Bundlers shorten it for production, and `data-component="Slider"` finds nothing any more. Pass `name`, or an object like `{ Slider }`, whose keys stay as they are.

Without a bundler, `gia.register(Slider)` is enough. A class on `window` is found without being registered, but `class Slider {}` in a script doesn't create one: write `window.Slider = class extends gia.Component {}`. Only classes of Gia are accepted, so markup can't call other functions.

## Order

All constructors run first, in the order of the page. Then the components are mounted in the same order, unless you set a priority. A higher number goes first, and the default is `0`:

```javascript
register(Header, { name: "Header", priority: 100 });
```

or in the class:

```javascript
class Header extends Component {
	static priority = 100;
}
```

A `BaseComponent` is always mounted before every `Component`, because `Component` waits for its `require()`. For the same reason, a component that loads a library is mounted later than its priority says. Priorities are only reliable among components of the same kind.

## Mount later

Some components aren't needed at the start:

```html
<div data-component="Reviews" data-mount="visible"></div>
<div data-component="Tracking" data-mount="idle"></div>
```

- `visible` waits until the element is at most 200 px away from the visible part of the page.
- `idle` waits until the browser has nothing else to do.

Both work in every build. Until then there is no instance, and `getComponentFromElement()` returns `null`.

## Load the code later

With Full, a function can take the place of a class. It is called when the first element needs it:

```javascript
loadComponents({
	Header,
	Reviews: () => import("./Reviews.js"),
});

// or
register(() => import("./Reviews.js"), { name: "Reviews" });
```

The class is the default export, or the export with the name of the component. Together with `data-mount="visible"`, the file isn't loaded before the visitor gets there.

In Mini and Nano this doesn't work: the file is loaded, but the component isn't mounted, and a warning is logged.

## Unmount

```javascript
removeComponents(container); // all components inside, and the one of the element itself
removeComponents(); // the whole page
destroyInstance(element); // a single one
```

Components inside are destroyed before those around them. Mounts that are still waiting are cancelled.

Do this before you replace HTML. Gia only notices by itself that an element is gone with automatic mounting.

## Add HTML later

A list that gets more items from the server. The HTML may contain components:

```javascript
class ProductList extends Component {
	constructor(element) {
		super(element);
		this.ref = { list: null, more: null };
		this.options = { url: "" };
		this.setState({ isLoading: false });
	}

	mount() {
		this.listen(this.ref.more, "click", this.load);
	}

	async load() {
		if (this.state.isLoading) return;
		this.setState({ isLoading: true });
		try {
			const response = await fetch(this.options.url, { signal: this.signal });
			const html = await response.text();
			if (!this.isMounted) return;
			this.ref.list.insertAdjacentHTML("beforeend", html);
			loadComponents(this.ref.list);
		} catch (error) {
			if (error.name !== "AbortError") console.error(error);
		}
		this.setState({ isLoading: false });
	}
}
```

- `loadComponents()` mounts the new components and leaves the others alone.
- If the new HTML has refs of the list itself, also call `this.updateRefs()`.
- To replace the content instead, call `removeComponents(this.ref.list)` before. Don't pass `this.element`: that destroys the component that is doing the work.

## Mount automatically

With Full, Gia can watch the page:

```javascript
import { config, loadComponents } from "gia";

config.set("autoMountComponents", true);
loadComponents();
```

| Change in the page | What happens |
| --- | --- |
| An element with `data-component` is added | It is mounted |
| An element is removed | Its components are destroyed |
| An element is moved | It keeps its component and the state |
| `data-component` is set, changed or removed | The component is mounted, replaced or destroyed |

Components have to be registered for this. Those that you only pass to `loadComponents({ … })` aren't found later.

## Without a line of JavaScript

```html
<script src="/js/gia.full.umd.js" data-auto-mount></script>
<script src="/js/Slider.js"></script>
```

With `data-auto-mount` on its own script tag, Gia calls `loadComponents()` after the page has loaded, and with Full it also switches on automatic mounting. The scripts after it still have time to register their components. This works with `defer` and with `<script type="module" src="/js/gia.full.mjs">` too. With `async`, Gia may mount right away.

The attribute has no effect on the script tag of your own bundle.
