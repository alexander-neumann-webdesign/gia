export function query(selector, context = document) {
	return typeof selector === "string" ? context.querySelector(selector) : selector;
}

export function queryAll(selector, context = document) {
	return typeof selector === "string" ? context.querySelectorAll(selector) : selector;
}

export function toggleClass(element, className, condition = null) {
	if (element && className) {
		_setClass(element, className, condition === null ? undefined : !!condition);
	}
}

// force: true adds, false removes, undefined toggles (like classList.toggle)
function _setClass(node, className, force) {
	const list = node?.classList;
	if (!list) return;
	if (typeof className === "string" && className.includes(" ")) {
		const classes = className.split(/\s+/);
		for (let i = 0; i < classes.length; i++) {
			if (classes[i]) list.toggle(classes[i], force);
		}
	} else {
		list.toggle(className, force);
	}
}

function modifyClass(nodes, className, force) {
	if (!nodes || !className) return nodes;
	// Check nodeType so elements with a length property (like <form> or <select>) stay single nodes
	if (nodes.length !== undefined && nodes.nodeType === undefined) {
		for (let i = 0; i < nodes.length; i++) _setClass(nodes[i], className, force);
	} else {
		_setClass(nodes, className, force);
	}
	return nodes;
}

export function removeClass(nodes, className) {
	return modifyClass(nodes, className, false);
}

export function addClass(nodes, className) {
	return modifyClass(nodes, className, true);
}

export function triggerEvent(element, eventType, params = null, options = null) {
	const init = options || { bubbles: true, cancelable: true };
	element.dispatchEvent(new CustomEvent(eventType, params === null ? init : { ...init, detail: params }));
}

/**
 * Shared by debounce() and throttle(): runs `func` with the latest arguments and `this`, either
 * once calls have stopped for `wait` ms, or (throttled) at most once every `wait` ms.
 */
function _limit(func, wait, throttled) {
	let timeout = null;
	let lastArgs = null;
	let lastThis = null;
	let lastCallTime = 0;
	const run = () => {
		const ctx = lastThis;
		const args = lastArgs;
		timeout = lastThis = lastArgs = null;
		lastCallTime = Date.now();
		func.apply(ctx, args);
	};
	const fn = function () {
		lastArgs = arguments;
		lastThis = this;
		let delay = wait;
		if (throttled) {
			delay -= Date.now() - lastCallTime;
			// More than `wait` left: the clock was set back
			if (delay <= 0 || delay > wait) {
				clearTimeout(timeout);
				run();
				return;
			}
			if (timeout) return;
		}
		clearTimeout(timeout);
		timeout = setTimeout(run, delay);
	};
	fn.cancel = () => {
		clearTimeout(timeout);
		timeout = lastArgs = lastThis = null;
		lastCallTime = 0;
	};
	return fn;
}

export function debounce(func, wait) {
	return _limit(func, wait);
}

export function throttle(func, wait) {
	return _limit(func, wait, true);
}
