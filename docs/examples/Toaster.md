<!-- Built by scripts/docs.mjs from demo/src/components/Toaster.mjs and examples/Toaster.php. Run `npm run build:docs` instead of editing it. -->

# Toaster

Short messages that stack up in a corner and disappear on their own. Hover to spread them out, swipe to dismiss one.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Toaster.html) · Files: [Toaster.js](../../examples/Toaster.js), [Toaster.scss](../../examples/Toaster.scss), [Toaster.php](../../examples/Toaster.php) · [How to use an example](readme.md#use-an-example)

- Listens for the event `toast` on the event bus: `gia.eventbus.emit("toast", { title, description, type, duration, closeButton })`. All of them are optional, and `type` is `"default"`, `"success"`, `"error"` or `"info"`.
- Toasts only fade in and out if the visitor prefers reduced motion.

## Markup

```html
<!-- Any script can add a toast -->
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Link copied' })">Message</button>
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Changes saved', description: 'They are online in a few seconds.', type: 'success' })">Success</button>
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Upload failed', description: 'The file is larger than 20 MB.', type: 'error' })">Error</button>

<!-- Once per page -->
<ol class="gia-toaster" data-component="Toaster"></ol>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `duration` | number (ms) | `4000` | Time until a toast disappears. Each toast can set its own. |
| `maxVisible` | number | `3` | How many can be seen at once. |
| `gap` | number (px) | `14` | Space between them while the list is spread out. |
| `expandOnHover` | boolean | `true` | Spreads the list out while the pointer or the focus is on it. |
| `closeButton` | boolean | `false` | Adds a button to close each toast. |
| `swipeThreshold` | number (px) | `50` | How far a toast has to be swiped to go. |
| `swipeVelocity` | number (px/ms) | `0.11` | Faster than that, and a shorter swipe is enough. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-duration`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--toaster-width` | `356px` | Width of the toasts. |
| `--toaster-edge` | `24px` | Distance from the corner. |
| `--lift-amount` | `14px` | How far each toast in the stack looks out behind the one before. |

## Variants

**Until closed**: `data-options='{"duration":15000,"closeButton":true}'`

## WordPress

From the head of `examples/Toaster.php`:

```text
The list that all toasts of a page appear in. Once per page, e.g. in footer.php.

Any script can add a toast:
gia.eventbus.emit('toast', { title: 'Saved', description: 'The changes are online.', type: 'success' });
```
