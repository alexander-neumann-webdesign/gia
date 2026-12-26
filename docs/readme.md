# Gia documentation

Gia is a small JavaScript framework for islands of interactivity on server-rendered and static websites. The server sends the HTML, and Gia attaches components to it: with a lifecycle, options, state, references to elements, and listeners and observers that are cleaned up when a component goes away. There is no virtual DOM and no template language.

## Guides

- [Getting started](getting-started.md): Install Gia and write a first component
- [Components](components.md): The lifecycle, from the constructor to `unmount()`
- [Refs and elements](refs.md): Reach the elements of a component with `this.ref`, `find()` and the class helpers
- [Options](options.md): Configure a component from its markup
- [State](state.md): `setState()`, `stateChange()` and styling by state
- [Events](events.md): `listen()`, `delegate()`, `data-action` and `this.signal`
- [Event bus](event-bus.md): Let components talk to each other
- [Observers](observers.md): Visibility, sizes, scrolling and media queries
- [Reading and writing the DOM](scheduling.md): `measure()` and `mutate()` against layout thrashing
- [Loading libraries](loading.md): `require()`, `loadScript()` and `loadStyle()`
- [Mounting](mounting.md): `loadComponents()`, `register()`, priorities, lazy and automatic mounting
- [Integrations](integrations.md): WordPress, Swup and Lenis
- [TypeScript](typescript.md): Types for state, options and refs

## Reference

- [API](api.md): Every function, method and property, and the builds that have it
- [Builds](builds.md): What Full, Mini and Nano contain
- [Common mistakes](common-mistakes.md): What goes wrong without an error message
- [Internals](internals.md): Several Gia bundles on one page, and what makes Gia fast
- [Gia for AI agents](ai-agents.md): A skill, files for agents, and a text for the `AGENTS.md` of your project
- [Examples](examples/readme.md): 39 components to copy, with their options
