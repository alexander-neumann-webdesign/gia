class TodoApp extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			storageKey: "gia-todo-app-data",
			deleteText: "Delete",
		};

		this.ref = {
			form: null,
			input: null,
			list: null,
			announcer: null, // aria-live region for accessibility announcements
		};

		this.setState({
			tasks: [], // Array of objects { id: string, text: string, completed: boolean }
		});
	}

	mount() {
		// this.listen() ignores missing refs and removes every listener when the component is destroyed
		this.listen(this.ref.form, 'submit', this.handleFormSubmit);

		// The tasks are rendered dynamically, so their events are delegated to the component element
		this.delegate('.todo-delete-btn', 'click', this.handleDeleteClick);
		this.delegate('.todo-checkbox', 'change', this.handleToggleChange);

		// Load initial state from localStorage
		try {
			const storedTasks = localStorage.getItem(this.options.storageKey);
			if (storedTasks) {
				const tasks = JSON.parse(storedTasks);
				if (Array.isArray(tasks)) {
					this.setState({ tasks });
				}
			}
		} catch (err) {
			console.warn("TodoApp: Failed to parse tasks from localStorage.", err);
		}
	}

	handleFormSubmit(event) {
		event.preventDefault();
		if (!this.ref.input) return;

		const text = this.ref.input.value.trim();
		if (!text) return;

		const newTask = {
			id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
			text: text,
			completed: false
		};

		const newTasks = [...this.state.tasks, newTask];
		this.setState({ tasks: newTasks });

		this.saveToStorage(newTasks);
		this.announce(`Task added: ${text}`);

		this.mutate(() => {
			this.ref.input.value = "";
			this.ref.input.focus();
		});
	}

	handleDeleteClick(event, deleteBtn) {
		this.deleteTask(deleteBtn.getAttribute('data-id'));
	}

	handleToggleChange(event, checkbox) {
		this.toggleTask(checkbox.getAttribute('data-id'), checkbox.checked);
	}

	deleteTask(id) {
		const tasks = this.state.tasks;
		const taskToDelete = tasks.find(t => t.id === id);

		if (!taskToDelete) return;

		const newTasks = tasks.filter(t => t.id !== id);
		this.setState({ tasks: newTasks });
		this.saveToStorage(newTasks);
		this.announce(`Task deleted: ${taskToDelete.text}`);
	}

	toggleTask(id, completed) {
		const tasks = this.state.tasks;
		const newTasks = tasks.map(t => {
			if (t.id === id) {
				return { ...t, completed };
			}
			return t;
		});

		this.setState({ tasks: newTasks });
		this.saveToStorage(newTasks);

		const task = newTasks.find(t => t.id === id);
		if (task) {
			this.announce(`Task ${completed ? 'completed' : 'uncompleted'}: ${task.text}`);
		}
	}

	saveToStorage(tasks) {
		try {
			localStorage.setItem(this.options.storageKey, JSON.stringify(tasks));
		} catch (err) {
			console.warn("TodoApp: Failed to save tasks to localStorage.", err);
		}
	}

	announce(message) {
		if (this.ref.announcer) {
			this.mutate(() => {
				this.ref.announcer.textContent = message;
			});
		}
	}

	stateChange(stateChanges) {
		if ('tasks' in stateChanges) {
			const newTasks = stateChanges.tasks;
			// Kept locally: the component may be destroyed (and lose its refs) while a transition still runs
			const list = this.ref.list;

			if (list) {
				// The stored tasks are simply there when the page loads
				const canAnimate = this.hasRendered && document.startViewTransition;
				this.hasRendered = true;

				if (canAnimate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
					this._setTransitionNames(list, true);

					const transition = document.startViewTransition(() => {
						this.renderTasks(newTasks);
						this._setTransitionNames(list, true);
					});
					this._transition = transition;

					transition.ready.catch(() => {});
					transition.finished.catch(() => {
						// Ignore AbortError when transition is skipped
					}).finally(() => {
						// The names still are in use if the next transition has already started
						if (this._transition === transition) this._setTransitionNames(list, false);
					});
				} else {
					this.renderTasks(newTasks);
				}
			}

			// Update a state attribute on the component itself for CSS styling based on task count
			const taskCount = newTasks.length;
			this.setState({ hasTasks: taskCount > 0 });
		}
	}

	_setTransitionNames(list, isTransitioning) {
		const items = list.children;
		for (let i = 0; i < items.length; i++) {
			const id = items[i].querySelector('.todo-delete-btn')?.getAttribute('data-id');
			items[i].style.viewTransitionName = isTransitioning && id ? `todo-${id}` : '';
		}
	}

	renderTasks(tasks) {
		if (!this.ref || !this.ref.list) return;

		// All elements are created anew: remember which one has the focus
		const focused = this.ref.list.contains(document.activeElement) ? document.activeElement : null;
		const focusedIndex = focused ? Array.prototype.indexOf.call(this.ref.list.children, focused.closest('li')) : -1;

		// Using a document fragment for efficient DOM manipulation
		const fragment = document.createDocumentFragment();

		for (let i = 0; i < tasks.length; i++) {
			const task = tasks[i];

			const li = document.createElement('li');
			li.className = 'todo-item';
			if (task.completed) {
				li.classList.add('is-completed');
			}

			const label = document.createElement('label');
			label.className = 'todo-label';

			const checkbox = document.createElement('input');
			checkbox.type = 'checkbox';
			checkbox.className = 'todo-checkbox';
			checkbox.checked = task.completed;
			checkbox.setAttribute('data-id', task.id);
			// For accessibility, label wraps checkbox, but aria-label is good too
			checkbox.setAttribute('aria-label', `Toggle completion for ${task.text}`);

			const textSpan = document.createElement('span');
			textSpan.className = 'todo-text';
			textSpan.textContent = task.text;

			label.appendChild(checkbox);
			label.appendChild(textSpan);

			const deleteBtn = document.createElement('button');
			deleteBtn.className = 'todo-delete-btn';
			deleteBtn.setAttribute('data-id', task.id);
			deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
			deleteBtn.textContent = this.options.deleteText;

			li.appendChild(label);
			li.appendChild(deleteBtn);

			fragment.appendChild(li);
		}

		// Clear existing list and append new fragment
		this.ref.list.replaceChildren(fragment);

		if (focused) {
			// The same task, or the one that took the place of a deleted task
			const items = this.ref.list.children;
			const id = focused.getAttribute('data-id');
			let index = tasks.findIndex((task) => task.id === id);
			if (index === -1) index = Math.min(focusedIndex, items.length - 1);
			items[index]?.querySelector(focused.matches('.todo-checkbox') ? '.todo-checkbox' : '.todo-delete-btn')?.focus();
		}
	}
}

gia.register(TodoApp);
