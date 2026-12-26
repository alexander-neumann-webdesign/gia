<!-- Built by scripts/docs.mjs from demo/src/components/TodoApp.mjs and examples/TodoApp.php. Run `npm run build:docs` instead of editing it. -->

# TodoApp

A list of tasks that is still there after a reload, and that tells screen readers what has changed.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/TodoApp.html) · Files: [TodoApp.js](../../examples/TodoApp.js), [TodoApp.scss](../../examples/TodoApp.scss), [TodoApp.php](../../examples/TodoApp.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<div class="todo-app" data-component="TodoApp">
	<!-- Tells screen readers what has changed -->
	<div class="visually-hidden" data-ref="announcer" aria-live="polite"></div>
	<form class="todo-form" data-ref="form">
		<label class="visually-hidden" for="new-todo">New task</label>
		<input type="text" class="todo-input" id="new-todo" data-ref="input" placeholder="What needs to be done?" required>
		<button type="submit" class="btn todo-submit-btn">Add</button>
	</form>
	<ul class="todo-list" data-ref="list" aria-label="Tasks"></ul>
	<p class="todo-empty">Nothing to do.</p>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `storageKey` | string | `"gia-todo-app-data"` | Where the list is stored in localStorage. Every list on the site needs one of its own. |
| `deleteText` | string | `"Delete"` | The button next to every task. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-storage-key`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--todo-width` | `30rem` | The greatest width of the list. |

## WordPress

From the head of `examples/TodoApp.php`:

```text
List of tasks, stored in the browser of the visitor

get_template_part('template-parts/todo-app');
```
