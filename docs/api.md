# API

Every export, method and property. "All" stands for Full, Mini and Nano, see [Builds](builds.md).

## Exports

With `import { … } from "gia"`, or as `gia.…` with a script tag.

### Mounting

| Export | Builds | Description |
| --- | --- | --- |
| `loadComponents([components], [context])` | All | Mounts the components in `context`, or on the whole page. `context` is an element or the document, not a selector. Without `components`, the registered ones are used. `loadComponents(context)` works too. See [Mounting](mounting.md). |
| `register(ComponentClass, [options])` | All | Makes a class known by its name. `options` are `name` (default: the name of the class) and `priority` (default: `0`). In Full, the class can be a [function that loads it](mounting.md#load-the-code-later); then `name` is required. |
| `removeComponents([context])` | All | Destroys all components in `context` and the one of `context` itself, by default on the whole page. `context` is an element or the document. With `null` nothing happens, with a selector Gia only logs a warning. Also takes the arguments of `loadComponents()`, but the first one is ignored. |
| `createInstance(element, name, ComponentClass, [options])` | All | Creates a component for one element and mounts it. Returns the instance, the existing one if there is one, or `null` if the constructor failed. |
| `destroyInstance(element)` | All | Destroys the component of an element. Takes the element, an ID or a selector. |
| `getComponentFromElement(element)` | All | Returns the component of an element, or `null`. Takes the element, an ID or a selector. |

### Classes

| Export | Builds | Description |
| --- | --- | --- |
| `Component` | Full, Mini | The class to extend. Has `require()`, and its `mount()` runs a moment later. |
| `BaseComponent` | All | The same without `require()`. Its `mount()` runs at once. See [Component or BaseComponent](components.md#component-or-basecomponent). |

### Scheduler

| Export | Builds | Description |
| --- | --- | --- |
| `measure(callback, [context])` | All | Runs `callback` in the next frame, before everything that writes. `context` is its `this`. Returns a task. See [Reading and writing the DOM](scheduling.md). |
| `mutate(callback, [context])` | All | The same, after everything that reads. |
| `clear(task)` | All | Cancels a task. Also takes the callback itself. Returns whether there was one. |

### eventbus

| Export | Builds | Description |
| --- | --- | --- |
| `eventbus` | Full, Mini | The [event bus](event-bus.md) of the page. |

| Method | Description |
| --- | --- |
| `eventbus.emit(event, [data])` | Calls all handlers of an event. |
| `eventbus.on(event, handler, [options])` | Adds a handler. `options` are `once` and `signal`. Returns a function that removes it. |
| `eventbus.once(event, handler, [options])` | The same for a single event. |
| `eventbus.off(event, [handler])` | Removes a handler, or all of the event, also those of components. Returns how many. |
| `eventbus.channel(namespace)` | Returns `{ emit, on, once, off }`, which put `namespace:` in front of every event. |

### config

| Export | Builds | Description |
| --- | --- | --- |
| `config` | All | The settings of the page. Change them before you mount components. |

`config.set(key, value)` and `config.get(key)` know these keys:

| Key | Default | Builds | Description |
| --- | --- | --- | --- |
| `autoBindActions` | `false` | Full | Reads [`data-action`](events.md#listeners-in-the-markup). |
| `autoMountComponents` | `false` | Full | [Mounts and destroys](mounting.md#mount-automatically) components when the page changes. |
| `attrPrefix` | `"data"` | All | The beginning of Gia's attributes. With `"g"` they are `g-component`, `g-ref`, `g-options`, `g-mount`, `g-action`, and `g-speed` for an option. The `data-` form still works for `mount`, `action` and single options, and state is always written to `data-*`. |

### utils

| Export | Builds | Description |
| --- | --- | --- |
| `utils` | All | Small helpers. |

| Function | Description |
| --- | --- |
| `utils.query(selector, [context])` | `querySelector()` in `context` or the document. An element is returned as it is. |
| `utils.queryAll(selector, [context])` | `querySelectorAll()`, likewise. |
| `utils.addClass(elements, className)` | Adds one or several classes to an element, a list or an array. |
| `utils.removeClass(elements, className)` | Removes them. |
| `utils.toggleClass(element, className, [condition])` | Switches classes of an element, or adds or removes them by `condition`. |
| `utils.triggerEvent(element, name, [detail], [options])` | Dispatches a `CustomEvent`. It bubbles and can be cancelled, unless `options` say otherwise. |
| `utils.debounce(callback, wait)` | Returns a function that calls `callback` once it hasn't been called for `wait` ms. Has `cancel()`. |
| `utils.throttle(callback, wait)` | Returns a function that calls `callback` at most every `wait` ms, and at last with the latest arguments. Has `cancel()`. |

## Component

What is available as `this.…` in a component. The names are taken: a method of your own with the same name [replaces the one of Gia](components.md#names).

### To write yourself

| Method | Builds | Description |
| --- | --- | --- |
| `require()` | Full, Mini | Only with `Component`. `mount()` waits for the promise it returns. |
| `mount()` | All | Starts the component. May return a function that cleans up. |
| `stateChange(changes)` | All | Called in the next frame after `setState()`, with the values that have changed. The object is a new one every time. |
| `unmount()` | All | Called when the component is destroyed, if `mount()` has run. |

See [Components](components.md#lifecycle).

### Properties

| Property | Builds | Description |
| --- | --- | --- |
| `element` | All | The root element. `null` after the component was destroyed. |
| `ref` | All | The elements with `data-ref`. Set it in the constructor to say which ones: `null` for one, `[]` for several, `{}` for all. See [Refs](refs.md). |
| `options` | All | The options. Set the defaults in the constructor. See [Options](options.md). |
| `state` | All | The current state. Read-only, change it with `setState()`. |
| `isMounted` | All | Whether the component is mounted. Read-only. |
| `signal` | All | An `AbortSignal` that aborts when the component is destroyed. See [this.signal](events.md#thissignal). |

### State and elements

| Method | Builds | Description |
| --- | --- | --- |
| `setState(changes)` | All | Changes the state. Takes an object, or a function that gets the state and returns one. See [State](state.md). |
| `updateRefs()` | All | Looks up the refs again after the markup has changed, and binds new `data-action` elements. |
| `getRef(name, [prefixed])` | All | Returns the selector of a ref, e.g. `[data-ref="item"]`. With `true`: `[data-ref="Gallery:item"]`. |
| `find(selector)` | All | The first match in the component, or `null`. |
| `findAll(selector)` | All | All matches in the component, as an array. |
| `addClass([target], className)` | All | Adds classes to the root element, or to `target`: an element or a selector. Returns the element. |
| `removeClass([target], className)` | All | Removes them. |
| `toggleClass([target], className, [condition])` | All | Switches them, or adds or removes them by `condition`. |

### Events of a component

| Method | Builds | Description |
| --- | --- | --- |
| `listen([target], event, handler, [options])` | All | Adds a listener until the component is destroyed. `target` is the root element by default. Returns a function that removes it. See [Events](events.md). |
| `delegate(selector, event, handler, [options])` | All | Listens for events of all elements in the component that match `selector`. `handler` gets the event and the element. Returns a function that removes it. |
| `emit(event, [data])` | All | Sends an event over the [event bus](event-bus.md). |
| `on(event, handler, [options])` | All | Listens on the event bus until the component is destroyed. Returns a function that ends it. |
| `channel(namespace)` | All | Like `eventbus.channel()`, but the listeners end with the component. |

### Frames

| Method | Builds | Description |
| --- | --- | --- |
| `measure(callback)` | All | Like the [export](#scheduler), but skipped if the component is destroyed before. `this` is the component. |
| `mutate(callback)` | All | Likewise. |

### Observing

The callbacks are described in [Observers](observers.md).

| Method | Builds | Description |
| --- | --- | --- |
| `observeIntersection(element, callback, [options])` | Full, Mini | Watches whether an element is visible. Does nothing if the element is `null`. `options` are those of `IntersectionObserver` and `once`. |
| `observeResize(element, callback)` | Full, Mini | Watches the size of an element. Does nothing if it is `null`. |
| `observeScroll(callback)` | Full, Mini | Watches the scroll position of the window. |
| `observeWindowResize(callback)` | Full, Mini | Watches the size of the window. |
| `observeMediaQuery(query, callback)` | Full, Mini | Watches a media query. Returns a function that stops it. |
| `unobserveIntersection(element, [callback])` | Full, Mini | Stops one callback, or all of the component for this element. |
| `unobserveResize(element, [callback])` | Full, Mini | Likewise. |
| `unobserveScroll(callback)` | Full, Mini | Stops a callback. |
| `unobserveWindowResize(callback)` | Full, Mini | Stops a callback. |
| `unobserveMediaQuery(query, [callback])` | Full, Mini | Stops one callback, or all of the component for this query. |

### Loading

| Method | Builds | Description |
| --- | --- | --- |
| `loadScript(idOrUrl, [globalName])` | Full, Mini | Loads a script once. The promise resolves to `window[globalName]`, or to `true` without a name. See [Loading libraries](loading.md). |
| `loadStyle(idOrUrl)` | Full, Mini | Loads a stylesheet once. |

## Attributes

| Attribute | On | Description |
| --- | --- | --- |
| `data-component` | The root element | The name of the component. |
| `data-ref` | An element inside | The name of the [ref](refs.md). `Parent:name` reaches out of a nested component. |
| `data-options` | The root element | [Options](options.md#json) as JSON. |
| `data-…` | The root element | A single [option](options.md#single-attributes). Gia also writes [state](state.md#state-in-the-markup) here. |
| `data-mount` | The root element | `visible` or `idle`: [mounts later](mounting.md#mount-later). |
| `data-action` | Any element | [Listeners](events.md#listeners-in-the-markup). Only in Full, with `autoBindActions`. |
| `data-auto-mount` | The script tag of Gia | [Mounts](mounting.md#without-a-line-of-javascript) without a call of `loadComponents()`. |
