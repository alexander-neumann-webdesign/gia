# Refs and elements

`this.ref` holds the elements of a component that have a `data-ref` attribute.

```html
<div data-component="Gallery">
	<button type="button" data-ref="next">Next</button>
	<img data-ref="slides" src="1.jpg" alt="">
	<img data-ref="slides" src="2.jpg" alt="">
</div>
```

```javascript
class Gallery extends Component {
	constructor(element) {
		super(element);
		this.ref = {
			next: null, // One element, or null if there is none
			slides: [], // An array, empty if there is none
		};
	}
}
```

- Set `this.ref` in the constructor, after `super(element)`. A [class field](common-mistakes.md#class-fields-for-ref-or-options) doesn't work.
- `this.ref = {}` collects every ref of the markup, each as an array.
- If several elements have the name of a single ref, the first one is used.
- `listen()`, `observeIntersection()` and `observeResize()` ignore a missing element, so an optional button needs no `if`.

## Refs and nested components

A ref belongs to the closest component around it. A parent never gets the refs of a component inside it, and the root element of that component belongs to the parent:

```html
<div data-component="Shop">
	<div data-component="Cart" data-ref="cart"><!-- a ref of Shop -->
		<button type="button" data-ref="checkout">Buy</button><!-- a ref of Cart -->
	</div>
</div>
```

To reach an element inside a nested component anyway, put the name of your component in front, as it is written in `data-component`:

```html
<div data-component="Shop">
	<form data-component="Form">
		<output data-ref="Shop:total"></output><!-- this.ref.total of Shop -->
	</form>
</div>
```

If one element of a ref has the prefix, all of them need it. The ones without are ignored, and Gia logs a warning.

## After the markup has changed

Refs are looked up once. After you have changed the HTML of the component, look them up again:

```javascript
this.ref.list.innerHTML = html;
this.updateRefs();
```

This also binds new [`data-action`](events.md#listeners-in-the-markup) elements.

## Elements without a ref

```javascript
this.find(".thumbnail"); // the first match inside the component, or null
this.findAll(".thumbnail"); // an array
```

Both also find elements in nested components. The same is true for the selector that `this.getRef("slides")` returns, `[data-ref="slides"]`. It is meant for `delegate()`, and it isn't an element.

## Classes

```javascript
this.addClass("is-ready"); // on the root element
this.addClass(".panel", "is-ready"); // on the first match inside the component
this.addClass(this.ref.panel, "is-ready"); // on an element
this.removeClass("is-ready is-loading"); // several at once
this.toggleClass("is-open", isOpen); // added if true, removed if false
```

If a class only repeats the state, you don't need it: style the [attribute](state.md#state-in-the-markup) instead.
