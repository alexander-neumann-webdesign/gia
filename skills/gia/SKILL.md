---
name: gia
description: Builds, changes and debugs interactive components with Gia, the JavaScript framework for server-rendered and static websites (github.com/alexander-neumann-webdesign/gia). Use it whenever a project contains Gia, even if nobody mentions the name. Signs are data-component and data-ref attributes, classes that extend gia.Component, Component or BaseComponent, calls of register() or loadComponents(), a script called gia.full, gia.mini or gia.nano, or "gia" in package.json. In such a project it covers every interactive part, such as a slider, modal, menu, accordion, tabs, form, filter, tooltip, counter, video or scroll effect, their WordPress templates, HTML that is loaded later, and components that don't mount, update or clean up. Also use it to add Gia to a website. Not for React, Vue, Svelte or Alpine components.
license: MIT
---

# Building with Gia

Gia attaches JavaScript components to HTML that the server has sent. It works differently from React, and the npm package `gia` is another framework with a similar API. So don't write it from memory: most mistakes cause no error message, and the component just does nothing.

## Documentation

Use the first of these folders that exists:

1. `node_modules/gia/docs/` in the project, because it fits the installed version
2. `${CLAUDE_PLUGIN_ROOT}/docs/`, which came with this skill (skip it if you see the name of a variable here, not a path)
3. https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/docs/

Open them with your tool for reading files, because shell commands are often not allowed outside of the project. Read the pages that the task needs, not all of them:

<!-- pages -->

- `getting-started.md`: Install Gia and write a first component
- `components.md`: The lifecycle, from the constructor to `unmount()`
- `refs.md`: Reach the elements of a component with `this.ref`, `find()` and the class helpers
- `options.md`: Configure a component from its markup
- `state.md`: `setState()`, `stateChange()` and styling by state
- `events.md`: `listen()`, `delegate()`, `data-action` and `this.signal`
- `event-bus.md`: Let components talk to each other
- `observers.md`: Visibility, sizes, scrolling and media queries
- `scheduling.md`: `measure()` and `mutate()` against layout thrashing
- `loading.md`: `require()`, `loadScript()` and `loadStyle()`
- `mounting.md`: `loadComponents()`, `register()`, priorities, lazy and automatic mounting
- `integrations.md`: WordPress, Swup and Lenis
- `typescript.md`: Types for state, options and refs
- `api.md`: Every function, method and property, and the builds that have it
- `builds.md`: What Full, Mini and Nano contain
- `common-mistakes.md`: What goes wrong without an error message
- `internals.md`: Several Gia bundles on one page, and what makes Gia fast
- `examples/readme.md`: 39 components to copy, with their options

<!-- /pages -->

## Steps

1. **See how the project uses Gia.** Find out which build it loads (Full, Mini or Nano: Mini and Nano silently ignore some features), whether components use the global `gia` or imports, where components, styles and templates are, and who calls `loadComponents()`. Do it the same way. If Gia isn't there yet, follow `getting-started.md`, and take Mini unless something needs Full.
2. **Look for an example.** If one in the list below comes close, read its page `examples/<Name>.md` in the documentation, and copy `<Name>.js`, `<Name>.scss` and, for WordPress, `<Name>.php` from the folder `examples/` next to `docs/`. They already handle the keyboard, screen readers, reduced motion and cleaning up. Then adapt them.
3. **Write the HTML first**, in the template that the server renders. The content should be there without JavaScript.
4. **Write the component** by the rules below.
5. **Connect it.** The script has to be loaded after Gia, the class has to be registered, and `loadComponents()` has to run after both.
6. **Try it in a browser** if you can. The console has no message from Gia, everything works with the keyboard, and nothing is left behind when the component is destroyed. With a script tag, `gia.removeComponents(); gia.loadComponents();` in the console shows whether it survives that.

If something doesn't work, read `common-mistakes.md` before you look for the cause elsewhere.

## The shape of a component

```html
<div data-component="Weather" data-url="/api/weather" data-interval="60000">
	<output data-ref="temperature">21°</output>
	<button type="button" data-ref="reload">Reload</button>
</div>
```

```javascript
// With a bundler: import { Component, register } from "gia", and `extends Component`
class Weather extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = { temperature: null, reload: null };
		this.options = { url: "", interval: 30000 };
		this.setState({ isLoading: false });
	}

	mount() {
		this.listen(this.ref.reload, "click", this.load);
		const timer = setInterval(this.load, this.options.interval);
		return () => clearInterval(timer);
	}

	async load() {
		if (this.state.isLoading) return;
		this.setState({ isLoading: true });
		try {
			const response = await fetch(this.options.url, { signal: this.signal });
			const { temperature } = await response.json();
			this.setState({ temperature });
		} catch (error) {
			if (error.name !== "AbortError") console.error(error);
		}
		this.setState({ isLoading: false });
	}

	stateChange(changes) {
		if ("temperature" in changes) this.ref.temperature.textContent = `${changes.temperature}°`;
	}
}

gia.register(Weather); // With a bundler: register(Weather, { name: "Weather" })
```

```css
[data-component="Weather"][data-is-loading="true"] {
	opacity: 0.5;
}
```

## Rules

<!-- rules -->

- Write the HTML first. `data-component="Name"` marks the root element, `data-ref="name"` the elements that the component needs. There are no templates, no JSX and no virtual DOM.
- In the constructor: `super(element)`, then `this.ref = { one: null, many: [] }`, `this.options = { …defaults }` and `this.setState({ …initial })`. Never use class fields for `ref`, `options` or `state`: they silently break them.
- In `mount()`: add listeners with `this.listen(target, "click", this.method)` or `this.delegate(".selector", "click", (event, element) => …)`, not with `addEventListener()`. They are removed automatically.
- Clean up only what Gia can't know about, such as timers and libraries: return a function from `mount()`, or write `unmount()`. An `async mount()` can't return one.
- Change state only with `this.setState()`. `this.state` is updated at once; `stateChange(changes)` runs in the next frame with the changed keys. Set new arrays and objects instead of changing the old ones.
- Update the DOM in `stateChange()`. The first state arrives there too and replaces what the server has rendered, so leave out what the markup already shows. Strings, numbers and booleans in the state are also written to `data-*` attributes of the root element (`isOpen` becomes `data-is-open="true"`), so prefer CSS for styling by state.
- Configure components with `data-*` attributes or JSON in `data-options`. Every option needs a default in the constructor. Use `""` for IDs and phone numbers, because `007` becomes `7` with any default that isn't a string. Objects in `data-options` replace the default, they aren't merged.
- Methods are bound to the component, except those that start with an underscore. Don't use the names of Gia's own methods, such as `find`, `on`, `emit`, `listen` or `channel`, for your own.
- For visibility, sizes, scrolling and media queries use `this.observeIntersection()`, `this.observeResize()`, `this.observeScroll()`, `this.observeWindowResize()` and `this.observeMediaQuery()`. Read their arguments at once and don't keep them.
- Read sizes in `this.measure()` and write in `this.mutate()` if both happen together.
- Components talk over the event bus: `this.emit("cart:add", { id })` and `this.on("cart:add", this.method)`.
- Load libraries in `async require()` with `this.loadScript(url, "GlobalName")` and `this.loadStyle(url)`. This needs `Component`, not `BaseComponent`.
- Register with a name, `register(Slider, { name: "Slider" })`, because bundlers rename classes. Then call `loadComponents()` once.
- Call `removeComponents(container)` before HTML is replaced, and `loadComponents(container)` after it was replaced or added. Both take an element, not a selector, and include the component of the container itself. For new refs in the markup of a mounted component, call `this.updateRefs()`.
- `data-action`, automatic mounting, wildcard events and `() => import()` components only work in the Full build. The first two are off by default. Nano has no `Component`, no observers, no script loading and no state in attributes.
- Before writing a common component (modal, slider, tabs, accordion, form, tooltip, …), look at the 39 examples of Gia and adapt one.

<!-- /rules -->

## Examples

<!-- examples -->

- Navigation: Header, OffCanvasMenu
- Accordions & tabs: Accordion, Tabs
- Overlays: BottomSheet, Modal, Toaster
- Mouse: CustomCursor, Magnetic, Tooltip, TooltipNative
- UI elements: ClipboardCopy, CountUp, ThemeToggle, QRCode
- Media: ImageComparison, ImageHolder, LightboxGallery, Slider, VideoHolder, VideoPlayer
- Scroll & motion: Marquee, Reveal, ScrollEffect, SplitText, TextFit
- Forms: Form, MultiStepForm, MultipleSelect, RangeSlider, UploadField
- Complex: FilterableList, FilterableListClassic, FilterableListGSAP, MapLibreMap, OpenStreetMap, MatterPhysicsBackground, PongGame, TodoApp

<!-- /examples -->
