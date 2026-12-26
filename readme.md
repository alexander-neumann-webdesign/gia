# Gia

A small JavaScript framework (~6.0KB to ~10.4KB gzipped) for islands of interactivity on server-rendered and static websites: WordPress, Laravel, Rails, Django, Astro or plain HTML.

[![license](https://img.shields.io/github/license/alexander-neumann-webdesign/gia.svg?style=flat-square)](LICENSE)
[![bundle size](<https://img.shields.io/badge/bundle%20size-(6.0kb_to_10.4kb_gzipped)-blue?style=flat-square>)](dist/gia.full.umd.js)

**[Documentation](docs/readme.md)** · **[Live demo](https://alexander-neumann-webdesign.github.io/gia/demo/)** · **[Examples](docs/examples/readme.md)** · **[API](docs/api.md)**

The server sends the HTML, and Gia attaches components to it. There is no virtual DOM, no template language, and no need for a build step.

- **Everything cleans up after itself.** Listeners, observers, event bus subscriptions and scheduled tasks end with their component.
- **State is styled with CSS.** `setState({ isOpen: true })` becomes `data-is-open="true"` on the element.
- **Options come from the markup.** `data-speed="500"` replaces a default of the component.
- **Pages load what they need.** Components can wait until they are visible, and load libraries when they are mounted.
- **It stays fast with hundreds of components.** They share their observers, and read and write the DOM in batches.

_This is an optimized fork of the original [Gia](https://github.com/giantcz/gia)._

## Installation

```bash
npm install github:alexander-neumann-webdesign/gia
```

> [!WARNING]
> Gia isn't published on npm. `npm install gia` installs the original framework, which is a different package.

Without a bundler, copy a file from [`dist/`](dist) to your site. Everything is in the global `gia` then:

```html
<script src="/js/gia.full.umd.js"></script>
```

## Quick start

```html
<div data-component="Counter" data-step="5">
	<button type="button" data-ref="decrease" aria-label="Decrease">−</button>
	<output data-ref="display">0</output>
	<button type="button" data-ref="increase" aria-label="Increase">+</button>
</div>
```

```javascript
import { Component, loadComponents, register } from "gia";

class Counter extends Component {
	constructor(element) {
		super(element);
		this.ref = { display: null, increase: null, decrease: null };
		this.options = { step: 1 };
		this.setState({ count: 0 });
	}

	mount() {
		this.listen(this.ref.increase, "click", () => this.add(this.options.step));
		this.listen(this.ref.decrease, "click", () => this.add(-this.options.step));
	}

	add(amount) {
		this.setState({ count: this.state.count + amount });
	}

	stateChange(changes) {
		if ("count" in changes) this.ref.display.textContent = changes.count;
	}
}

register(Counter, { name: "Counter" });
loadComponents();
```

[Getting started](docs/getting-started.md) explains it line by line.

## Builds

| Build | Import | Description | UMD, gzipped (raw) | ESM, gzipped (raw) |
| --- | --- | --- | --- | --- |
| **Full Build** | `gia` | Everything, including `data-action`, automatic mounting, `import()` of components and wildcard events | ~10.4 KB (27.8 KB) | ~10.2 KB (27.4 KB) |
| **Mini Build** | `gia/mini` | Without these four. Enough for most websites and all examples | ~8.5 KB (22.5 KB) | ~8.3 KB (22.1 KB) |
| **Nano Build** | `gia/nano` | Also without observers, script loading, `require()` and state in attributes | ~6.2 KB (16.3 KB) | ~6.0 KB (16.0 KB) |

[Builds](docs/builds.md) compares them feature by feature.

## Documentation

- **Basics**: [Getting started](docs/getting-started.md) · [Components](docs/components.md) · [Refs](docs/refs.md) · [Options](docs/options.md) · [State](docs/state.md) · [Events](docs/events.md)
- **More**: [Event bus](docs/event-bus.md) · [Observers](docs/observers.md) · [Reading and writing the DOM](docs/scheduling.md) · [Loading libraries](docs/loading.md) · [Mounting](docs/mounting.md)
- **Setup**: [WordPress, Swup and Lenis](docs/integrations.md) · [TypeScript](docs/typescript.md) · [Builds](docs/builds.md)
- **Reference**: [API](docs/api.md) · [Common mistakes](docs/common-mistakes.md) · [Internals](docs/internals.md)

**[39 examples](docs/examples/readme.md)** from accordion to video player can be copied as they are, each with JavaScript, SCSS and a WordPress template. The [demo](https://alexander-neumann-webdesign.github.io/gia/demo/) shows them with controls for all of their options.

**AI agents** find the documentation in [llms.txt](llms.txt). [Gia for AI agents](docs/ai-agents.md) has a skill for Claude Code, and a text for the `AGENTS.md` of your project.

## Contributing

```bash
npm install
npm run dev    # the demo, built again whenever an example changes
npm run build  # dist/
npm test       # the tests and the type check, after a build
```

[AGENTS.md](https://github.com/alexander-neumann-webdesign/gia/blob/master/AGENTS.md) describes the repository and its rules, for people as well as for agents.

## License

Gia is open source under the [MIT License](LICENSE).

_Maintained and optimized by [Alexander Neumann](https://www.alexanderneumann.at)._
