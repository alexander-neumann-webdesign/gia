export default {
	name: "TodoApp",
	description: "A list of tasks that is still there after a reload, and that tells screen readers what has changed.",
	keywords: "checklist local storage",
	layout: "wide",
	height: 400,
	options: {
		storageKey: { default: "gia-todo-app-data", description: "Where the list is stored in localStorage. Every list on the site needs one of its own." },
		deleteText: { default: "Delete", description: "The button next to every task." },
	},
	styles: {
		"--todo-width": { default: 30, min: 16, max: 60, step: 1, unit: "rem", description: "The greatest width of the list." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<div class="todo-app" data-component="TodoApp" {{options}}>
	<!-- Tells screen readers what has changed -->
	<div class="visually-hidden" data-ref="announcer" aria-live="polite"></div>
	<form class="todo-form" data-ref="form">
		<label class="visually-hidden" for="new-todo">New task</label>
		<input type="text" class="todo-input" id="new-todo" data-ref="input" placeholder="What needs to be done?" required>
		<button type="submit" class="btn todo-submit-btn">Add</button>
	</form>
	<ul class="todo-list" data-ref="list" aria-label="Tasks"></ul>
	<p class="todo-empty">Nothing to do.</p>
</div>`,
};
