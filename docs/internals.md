# Internals

You don't need this page to use Gia. It explains what happens when several copies of Gia meet, and why the code looks the way it does.

## Several bundles on one page

A theme, a plugin and an embedded widget may each bring their own Gia. All copies share these objects on `globalThis`:

| Object | What is shared |
| --- | --- |
| `__gia_store__` | Which element has which component. No element is mounted twice, and `getComponentFromElement()` finds the components of every copy. |
| `__gia_config__` | The settings of `config`. |
| `__gia_eventbus__` | The event bus. If Mini has created it, Full adds wildcards to the same object and keeps the listeners. |
| `__gia_scheduler__` | The tasks of `measure()` and `mutate()`. |
| `__gia_deferred__` | Mounts that are still waiting. |
| `__gia_automount__` | The `MutationObserver` of automatic mounting. There is only one. |

A component of one copy can be mounted and destroyed by another. Gia recognises its classes by `Symbol.for("gia.component")`, which is the same everywhere.

With script tags, all copies end up in the same `window.gia`. Registered components are always kept. For everything else, the most capable build wins:

- Full replaces the functions of Mini, and Mini those of Nano.
- An equal or smaller build only adds what is missing.

So a small widget can't take features away from the page around it, whatever the order of the scripts.

## What makes it fast

- **Shared observers.** There is one listener for scrolling, one for the window size, one `ResizeObserver`, and one `IntersectionObserver` per set of options.
- **Batches.** State changes, `measure()` and `mutate()` of all components run in one `requestAnimationFrame()`.
- **Little garbage.** What runs per frame or scroll event reuses its objects and avoids creating functions. This is why observers pass the same object every time.
- **Listeners without a signal.** `listen()`, `delegate()`, `on()` and `data-action` keep their own list of what to undo. Browsers take several times as long to add and remove a listener with an `AbortSignal`.
- **Compiled while loading.** The files start with `//# allFunctionsCalledOnLoad`. Chromium 136 and later then compiles them on a background thread, which takes about a third off the script time of loading Gia and mounting the components of a page. Other browsers ignore the comment, and so do bundlers that take Gia into your own file.

`npm run bench` measures mounting and unmounting.

## Security

The names in `data-component` and `data-action` come from the markup, so they can't reach everything:

- A component is only looked up among your classes and those classes on `window` that come from Gia. Other global functions are never called.
- An action can't call methods of Gia, or methods that start with an underscore.
- `loadScript()` and `loadStyle()` only accept tags of the right type, so another element with the same ID can't take their place.

Gia doesn't escape anything for you. Use `textContent` instead of `innerHTML` for text from visitors.
