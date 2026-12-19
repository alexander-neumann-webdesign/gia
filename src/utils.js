export function query(selector, context = document) {
	return typeof selector === "string" ? context.querySelector(selector) : selector;
}

export function queryAll(selector, context = document) {
	return typeof selector === "string" ? context.querySelectorAll(selector) : selector;
}

export function toggleClass(element, className, condition = null) {
	if (element && className) {
		_applyClassAction(element, className, "toggle", condition === null ? undefined : !!condition);
	}
}

function _applyClassAction(node, className, action, force) {
	const list = node?.classList;
	if (!list) return;
	if (typeof className === "string" && className.indexOf(" ") !== -1) {
		const classes = className.trim().split(/\s+/);
		for (let i = 0; i < classes.length; i++) {
			if (classes[i]) force === undefined ? list[action](classes[i]) : list.toggle(classes[i], force);
		}
	} else {
		force === undefined ? list[action](className) : list.toggle(className, force);
	}
}

function modifyClass(nodes, className, action) {
	if (!nodes || !className) return nodes;
	// Check nodeType so elements with a length property (like <form> or <select>) stay single nodes
	if (nodes.length !== undefined && nodes.nodeType === undefined) {
		for (let i = 0; i < nodes.length; i++) _applyClassAction(nodes[i], className, action);
	} else {
		_applyClassAction(nodes, className, action);
	}
	return nodes;
}

export function removeClass(nodes, className) {
	return modifyClass(nodes, className, "remove");
}

export function addClass(nodes, className) {
	return modifyClass(nodes, className, "add");
}

const defaultTriggerOptions = { bubbles: true, cancelable: true, detail: null };

export function triggerEvent(element, eventType, params = null, options = null) {
	const init = options
		? params !== null
			? { ...options, detail: params }
			: options
		: params === null
		? defaultTriggerOptions
		: { bubbles: true, cancelable: true, detail: params };
	element.dispatchEvent(new CustomEvent(eventType, init));
}

export function debounce(func, wait) {
	let timeout;
	let lastArgs = null;
	let lastThis = null;
	const later = () => {
		clearTimeout(timeout);
		if (lastArgs) {
			const ctx = lastThis;
			const args = lastArgs;
			lastThis = lastArgs = null;
			func.apply(ctx, args);
		}
	};
	const fn = function () {
		lastArgs = arguments;
		lastThis = this;
		clearTimeout(timeout);
		timeout = setTimeout(later, wait);
	};
	fn.cancel = () => {
		clearTimeout(timeout);
		lastArgs = lastThis = null;
	};
	return fn;
}

export function throttle(func, wait) {
	let timeout = null;
	let lastArgs = null;
	let lastThis = null;
	let lastCallTime = 0;
	const run = () => {
		const ctx = lastThis;
		const args = lastArgs;
		lastThis = lastArgs = null;
		func.apply(ctx, args);
	};
	const fn = function () {
		const now = Date.now();
		const remaining = wait - (now - lastCallTime);
		lastArgs = arguments;
		lastThis = this;
		if (remaining <= 0 || remaining > wait) {
			if (timeout) {
				clearTimeout(timeout);
				timeout = null;
			}
			lastCallTime = now;
			run();
		} else if (!timeout) {
			timeout = setTimeout(() => {
				lastCallTime = Date.now();
				timeout = null;
				run();
			}, remaining);
		}
	};
	fn.cancel = () => {
		if (timeout) {
			clearTimeout(timeout);
			timeout = null;
		}
		lastArgs = lastThis = null;
		lastCallTime = 0;
	};
	return fn;
}
