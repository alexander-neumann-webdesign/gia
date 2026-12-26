# Reading and writing the DOM

If a script writes to the DOM and then reads a size, the browser has to calculate the layout in between. When many components take turns, it does so many times per frame. This is called layout thrashing.

`measure()` and `mutate()` sort the work of all components: in the next frame, everything that reads runs first, and everything that writes runs after it.

```javascript
class Tooltip extends Component {
	place() {
		this.measure(() => {
			const { left, width } = this.ref.button.getBoundingClientRect();

			this.mutate(() => {
				this.element.style.left = `${left + width / 2}px`;
			});
		});
	}
}
```

- `mutate()` inside of `measure()` still runs in the same frame. `measure()` inside of `mutate()` runs in the next one.
- If the component is destroyed before that, its tasks are skipped.
- `stateChange()` runs among the `mutate()` tasks. Read sizes in it with `this.measure()`.
- Both return a task that `clear(task)` cancels.

## Outside of components

`measure()` and `mutate()` are also exports of Gia. Use them

- outside of components,
- for work that has to happen even if the component is gone by then, e.g. in `unmount()`:

```javascript
import { mutate } from "gia";

class Overlay extends Component {
	unmount() {
		mutate(() => document.documentElement.classList.remove("is-locked"));
	}
}
```

- for animations. Pass the same method every time, so nothing new is created per frame, and stop it in `unmount()`:

```javascript
import { clear, mutate } from "gia";

class Wheel extends Component {
	mount() {
		this.angle = 0;
		mutate(this.tick);
	}

	tick() {
		this.angle += 1;
		this.element.style.rotate = `${this.angle}deg`;
		mutate(this.tick);
	}

	unmount() {
		clear(this.tick);
	}
}
```
