// Singleton state on globalThis (the window in browsers) shared by every Gia bundle on the page
const state = globalThis.__gia_scheduler__ || (globalThis.__gia_scheduler__ = {
	reads: [],
	writes: [],
	scheduled: false,
	currentReads: null,
	currentWrites: null,
	tempReads: [],
	tempWrites: [],
});

state.tempReads ||= [];
state.tempWrites ||= [];

function _run(list) {
	for (let i = 0; i < list.length; i++) {
		const task = list[i];
		if (task) {
			try {
				task();
			} catch (e) {
				console.error(e);
			}
		}
	}
	list.length = 0;
}

function flush() {
	state.scheduled = false;

	// Flush reads (Measures)
	const currentReads = state.reads;
	state.currentReads = currentReads;
	state.reads = state.tempReads;
	_run(currentReads);
	state.tempReads = currentReads;
	state.currentReads = null;

	// Flush writes (Mutates)
	const currentWrites = state.writes;
	state.currentWrites = currentWrites;
	state.writes = state.tempWrites;
	_run(currentWrites);
	state.tempWrites = currentWrites;
	state.currentWrites = null;

	// If new tasks were scheduled during the flush, schedule another frame
	if (state.reads.length || state.writes.length) schedule();
}

function schedule() {
	if (typeof window !== "undefined" && !state.scheduled) {
		state.scheduled = true;
		window.requestAnimationFrame(flush);
	}
}

// Each context-bound task gets its own wrapper (not pooled, so a stale clear() handle never
// cancels a later unrelated task).
function _enqueue(list, fn, ctx) {
	let task = fn;
	if (ctx) {
		task = () => fn.call(ctx);
		task.fn = fn;
	}
	list.push(task);
	schedule();
	return task;
}

export function measure(fn, ctx) {
	return _enqueue(state.reads, fn, ctx);
}

export function mutate(fn, ctx) {
	return _enqueue(state.writes, fn, ctx);
}

function _clearFromList(list, task) {
	if (!list || !list.length || typeof task !== "function") return false;
	const index = list.indexOf(task);
	if (index > -1) {
		list[index] = null;
		return true;
	}

	// Allow clear(originalFn) for tasks scheduled with a context
	for (let i = 0; i < list.length; i++) {
		const t = list[i];
		if (t && t.fn === task) {
			list[i] = null;
			return true;
		}
	}

	return false;
}

export function clear(task) {
	return (
		_clearFromList(state.reads, task) ||
		_clearFromList(state.writes, task) ||
		_clearFromList(state.currentReads, task) ||
		_clearFromList(state.currentWrites, task)
	);
}
