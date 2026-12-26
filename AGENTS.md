# Working on Gia

Gia is a small framework that attaches JavaScript components to server-rendered HTML. This file is for people and agents who change this repository. To write components with Gia, start with [docs/readme.md](docs/readme.md) and [docs/common-mistakes.md](docs/common-mistakes.md).

## What is where

| Path | Content |
| --- | --- |
| `src/` | The framework, one file per feature |
| `lib/main.js`, `lib/mini.js`, `lib/nano.js` | The exports of the three builds |
| `types/` | The types, written by hand |
| `dist/` | The built files. **Generated and committed** |
| `examples/` | 39 components, each as `.js`, `.scss` and `.php` |
| `demo/src/components/<Name>.mjs` | The markup, options and notes of an example, for the demo and the docs |
| `demo/index.html`, `demo/pages/`, `demo/preview/`, `demo/assets/css/*.css`, `demo/assets/img/*.svg` | The demo. **Generated and committed** |
| `docs/*.md`, `docs/examples/readme.md` | The guides, written by hand. Only the list of examples is generated |
| `docs/examples/<Name>.md`, `llms.txt`, `llms-full.txt` | **Generated and committed** |
| `skills/gia/SKILL.md` | The skill for websites that use Gia. The rules, pages and examples between the comments are generated |
| `plugin/`, `.claude-plugin/` | The plugin for Claude Code with the skill, and the list it is installed from. `docs`, `examples` and `skills` in `plugin/` are links, whose content is copied when somebody installs it. It has no `package.json`, because Claude Code would install everything in there |
| `tests/` | Playwright tests, and `types.test.ts` for the types |
| `.jules/` | Notes of earlier agents. Partly outdated: if they disagree with the code, the code is right |

Never edit generated files. Change their source and build them again.

## Commands

| Command | When |
| --- | --- |
| `npm run build` | After a change in `src/` or `lib/`, and before the tests: many of them load `dist/` |
| `npm run sizes` | After a build that changes the size. Writes the sizes into `readme.md` |
| `npm run build:demo` | After a change in `examples/`, `demo/src/` or the SCSS of the demo |
| `npm run build:docs` | After a change in `docs/`, `skills/`, `demo/src/components/` or the head of an example's `.php` |
| `npm test` | Before every commit. All tests and the type check |
| `npx playwright test tests/state.spec.js` | A single file |
| `npm run typecheck` | Only the types |
| `npx playwright install chromium` | Once, if Playwright says that the browser is missing |
| `npm run bench` | Before and after a change that is meant to make Gia faster |

Tests fail if the demo, the docs or the sizes are older than their sources.

## Changing the framework

- **Three builds from one source.** `__GIA_MINI__` is true in Mini and Nano, `__GIA_NANO__` only in Nano. Guard code with `typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__`, because the tests also load `src/` without a build.
- **Every byte counts.** Compare the output of `npm run build` before and after. A feature that only few websites need belongs into Full, or into an example.
- **Private names** start with an underscore, and the build shortens them. A new one on component instances has to be added to `INSTANCE_PROPS` in `vite.shared.mjs`. `tests/private-names.spec.js` fails otherwise.
- **Several bundles on one page.** Whatever one copy of Gia reads from an object that another copy has created needs a stable name: add it to `reserveProps` in `vite.shared.mjs`. Older versions may be on the same page, so don't change the meaning of these names. See [docs/internals.md](docs/internals.md).
- **No garbage in hot paths.** Code that runs per frame, per scroll event or per mounted element shouldn't create arrays, objects or functions. Elsewhere, choose what is easier to read.
- **Markup isn't trusted.** Names from attributes must not reach functions that aren't meant for them. See `src/loadComponents.js` and `src/actions.js`.
- **A change of the API** also needs `types/`, a test in `tests/types.test.ts`, the table in [docs/api.md](docs/api.md) and the guide it belongs to. `tests/docs.spec.js` compares the table with the three builds.

## Changing the examples

- They have to work with **Mini**, not only with Full: no `data-action`, no automatic mounting, no `import()` components, no wildcards.
- They use the global `gia`, extend `gia.Component`, and end with `gia.register(Name)`.
- Clean up everything in `unmount()`. A component can be mounted, destroyed and mounted again on the same element.
- Respect `prefers-reduced-motion`, the keyboard and screen readers.
- Colours and easing are custom properties that all examples share, such as `--color-text` and `--ease-out`. Each SCSS file lists those it uses at the top, in `:where(:root)`: a website that sets them on `:root` wins, whatever the order of the files. Their defaults are the same in every example, and SCSS variables are only for what doesn't exist in CSS, such as the parameters of a mixin.
- `element.animate()` doesn't take custom properties. Read them with `getComputedStyle()`, with a fallback.
- Escape everything in the PHP templates. A test tries to break out of them.
- A new example needs its three files, `demo/src/components/<Name>.mjs`, and its name in `demo/src/categories.mjs`. The options described there have to match the defaults in the code.
- What a visitor should know but can't see in the options, such as events or reduced motion, belongs into `notes` in `demo/src/components/<Name>.mjs`.

The demo looks plain and digital: no themed decoration, and drawn graphics instead of photos.

`keywords` in `demo/src/components/<Name>.mjs` are for the search of the demo: what somebody would type who doesn't know the name, such as "faq" or "carousel".

## Changing the documentation

- Write for somebody who sees Gia for the first time. Short sentences, and an example before the explanation.
- Say what happens, not how great it is.
- Try out what you write. Statements in [docs/common-mistakes.md](docs/common-mistakes.md) are covered by `tests/docs.spec.js`: add yours there.
- Name the builds if something isn't in all of them.
- Every fact has one place. Link to it from elsewhere.
- A new page also belongs into the list in `docs/readme.md`, from which `llms.txt` and the skill are built.
- The rules for agents are in `docs/ai-agents.md`. `llms.txt` and the skill get them from there.
- Never write `npm install gia`, except as a warning. That is another package, and Gia isn't published on npm: `"private": true` in `package.json` prevents it.

## Style

- Tabs, double quotes in new files, semicolons. Older files keep the style they have.
- Comments say why, not what.
- Commit messages follow Conventional Commits, e.g. `fix(examples): a quick tap no longer leaves the BottomSheet in a drag`. The text says what is different for the user of Gia.
