# Event bus

Components talk to each other by events that everyone on the page can hear.

```javascript
class Product extends Component {
	addToCart() {
		this.emit("cart:add", { id: 101 });
	}
}

class Cart extends Component {
	mount() {
		this.on("cart:add", this.handleAdd);
	}

	handleAdd({ id }) {
		console.log(`Product ${id} was added`);
	}
}
```

- `this.on()` ends with the component. It returns a function that ends it earlier, and `{ once: true }` as the third argument ends it after the first event.
- Handlers run at once, in the order in which they were added. An error in one of them is logged and doesn't stop the others.
- A component only hears events after it has been mounted. There is no history.

## Outside of components

```javascript
import { eventbus } from "gia";

const stop = eventbus.on("cart:add", ({ id }) => console.log(id));
eventbus.emit("cart:add", { id: 101 });
stop();
```

This one goes on until you stop it, or until the `signal` in its options aborts. Nano has no `eventbus` export, but its components have `emit()`, `on()` and `channel()`.

## The payload

Pass an object. Gia adds the name of the event to it as `_name`, and every handler gets the same object. Anything that isn't an object is lost: with `emit("saved", 5)` handlers get `{ _name: "saved" }`. Write `emit("saved", { count: 5 })`. A frozen object arrives without `_name`.

## Wildcards

Only in Full:

```javascript
this.on("cart:*", (event) => console.log(event._name)); // cart:add, cart:remove, …
eventbus.on("*", (event) => analytics.track(event._name)); // everything
```

The prefix can end with `:` or `.`.

## Channels

A channel writes the prefix for you:

```javascript
mount() {
	const cart = this.channel("cart");
	cart.on("add", this.handleAdd); // cart:add
	cart.emit("open"); // cart:open
}
```

Listeners of `this.channel()` end with the component, those of `eventbus.channel()` don't.
