# Options

Options configure a component from its markup. The component sets the defaults, and the markup replaces some of them.

```javascript
class Slider extends Component {
	constructor(element) {
		super(element);
		this.options = {
			speed: 300,
			autoplay: false,
			theme: "light",
			pagination: { clickable: false, type: "dots" },
		};
	}
}
```

```html
<div data-component="Slider" data-speed="500" data-autoplay data-theme="dark"></div>
```

`this.options` is now `{ speed: 500, autoplay: true, theme: "dark", pagination: { … } }`.

Set the defaults in the constructor, after `super(element)`. A [class field](common-mistakes.md#class-fields-for-ref-or-options) doesn't work.

## Single attributes

The name is the one of the option in kebab-case: `maxItems` is `data-max-items`. Only options that have a default are read. Write `null` if there is no useful one.

The type of the default decides what the text becomes:

| Default | Attribute | Result |
| --- | --- | --- |
| A string | `data-zip="007"` | `"007"`, always the text as it is |
| A boolean | `data-autoplay` | `true` |
| Anything but a string | `"true"`, `"false"` | `true`, `false` |
| Anything but a string | `"500"`, `"007"` | `500`, `7` |
| Anything but a string | `"fast"`, `"[1, 2]"` | `"fast"`, `"[1, 2]"`: the text, also for a list |

For IDs, phone numbers and postcodes, use `""` as the default, not `null`. Otherwise `007` becomes `7`.

## JSON

For lists and objects, or many options at once:

```html
<div data-component="Slider" data-options='{"speed": 500, "pagination": {"clickable": true}}'></div>
```

> [!IMPORTANT]
> Objects are replaced, not merged. Here `pagination` is `{ clickable: true }`, and `type` is gone. Write down the whole object, or merge it in the constructor:

```javascript
const pagination = { clickable: false, type: "dots" };

this.options = { speed: 300, pagination };
this.options.pagination = { ...pagination, ...this.options.pagination };
```

JSON may also contain options without a default. If it can't be parsed, Gia logs an error and uses the rest.

## Which one wins

From weak to strong:

1. the defaults in the constructor
2. options passed to `createInstance()`
3. single attributes
4. `data-options`

## Options from JavaScript

```javascript
import { createInstance } from "gia";

createInstance(element, "Slider", Slider, { speed: 500 });
```

The constructor has to pass them on, otherwise they are lost:

```javascript
class Slider extends Component {
	constructor(element, options) {
		super(element, options);
		this.options = { speed: 300 };
	}
}
```

## Good to know

- Options are read when `this.options` is set. Later changes of the attributes have no effect.
- `this.options` is an ordinary object. You may change it, as with `pagination` above.
- The names `component`, `ref`, `options`, `action` and `mount` belong to Gia.
- An option and a [state](state.md#state-in-the-markup) of the same name share an attribute. The option is read first, and the attribute gets its value back when the component is destroyed.
