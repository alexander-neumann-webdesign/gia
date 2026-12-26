# Gia for AI agents

Coding agents don't know Gia well, and often mix it up with the original framework or with React. These files help them.

| File | Content |
| --- | --- |
| [llms.txt](../llms.txt) | The rules below and a list of all pages |
| [llms-full.txt](../llms-full.txt) | All guides and the API reference in one file |
| [examples/](examples/readme.md) | One page per example, with its markup and options |

If Gia is installed with npm, all of them are also in `node_modules/gia/`, together with the [types](../types/index.d.ts) and the [code of the examples](../examples/). Otherwise give the agent this address:

```text
https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/llms.txt
```

## A skill for Claude Code

The skill is loaded when a task has to do with Gia. You install it once for all of your projects, and it brings the documentation and the examples along:

```bash
claude plugin marketplace add alexander-neumann-webdesign/gia
claude plugin install gia@gia
```

To update it later, run `claude plugin marketplace update gia` and then `claude plugin update gia@gia`.

In a running session, the same commands are `/plugin marketplace add alexander-neumann-webdesign/gia` and `/plugin install gia@gia`. For sessions in the cloud, add the plugin to your account at [claude.ai/customize/plugins](https://claude.ai/customize/plugins) and start a new session.

To give the skill to everybody who works on a website, copy the folder [`skills/gia/`](../skills/gia/) into `.claude/skills/` of the project. It then reads the documentation in `node_modules/gia/` or online. Other agents that know the format `SKILL.md` can use the same folder.

## For your project

Without the skill, copy this into the `AGENTS.md` or `CLAUDE.md` of a website that uses Gia, and delete what doesn't apply:

```markdown
## Gia

This project uses Gia (github:alexander-neumann-webdesign/gia), which attaches JavaScript components to HTML from the server. The npm package called `gia` is a different framework: never run `npm install gia`. The documentation is in `node_modules/gia/docs/readme.md`, or online at https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/llms.txt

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
```
