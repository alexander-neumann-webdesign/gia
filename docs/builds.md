# Builds

There are three builds. A component that works with Nano also works with Mini and Full.

| | Full | Mini | Nano |
| --- | --- | --- | --- |
| Import | `gia` | `gia/mini` | `gia/nano` |
| Script tag | `gia.full.umd.js` | `gia.mini.umd.js` | `gia.nano.umd.js` |
| `BaseComponent` with refs, options, state, `listen()`, `delegate()`, `signal` | Yes | Yes | Yes |
| `emit()`, `on()`, `channel()` | Yes | Yes | Yes |
| `measure()`, `mutate()` | Yes | Yes | Yes |
| `loadComponents()`, `register()`, priorities, `data-mount`, `data-auto-mount` | Yes | Yes | Yes |
| [State in the markup](state.md#state-in-the-markup) | Yes | Yes | No |
| `Component` with `require()` | Yes | Yes | No |
| `loadScript()`, `loadStyle()` | Yes | Yes | No |
| [Observers](observers.md) | Yes | Yes | No |
| The `eventbus` export | Yes | Yes | No |
| [Wildcards](event-bus.md#wildcards) of the event bus | Yes | No | No |
| [`data-action`](events.md#listeners-in-the-markup) | Yes | No | No |
| [Automatic mounting](mounting.md#mount-automatically) | Yes | No | No |
| [Loading the code of a component later](mounting.md#load-the-code-later) | Yes | No | No |

The sizes are in the [readme](../readme.md#builds).

## Which one to use

- **Mini** is enough for most websites. All examples work with it.
- **Full** if you want to use one of the last four rows.
- **Nano** for a few small components, or for a widget that is embedded into other sites.

What a build doesn't have, it mostly doesn't mention: Mini ignores `data-action`, `autoMountComponents` and wildcards without a warning.

## Several on one page

A site and an embedded widget may each bring their own Gia. They share their components, the event bus and the configuration, and no element is mounted twice. With script tags, the most capable build provides `window.gia`, whatever the order. [Internals](internals.md) has the details.
