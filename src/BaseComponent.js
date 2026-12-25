import config, { getAttrs, hasOwn, isInsideNested } from "./config.js";
import { dataAttr } from "./kebab.js";
import { toggleClass, addClass, removeClass } from "./utils.js";
import { components } from "./store.js";
import { enqueueSetState, flushStateChanges, cleanupComponentState, releaseHeldStateChanges } from "./state.js";
import { loadScript, loadStyle } from "./loaders.js";
import { autoBindActions, unbindActions } from "./actions.js";
import eventbus, { createChannel } from "./eventbus.js";
import { GIA_COMPONENT } from "./brand.js";
import { measure, mutate } from "./scheduler.js";
import {
	observeScroll,
	unobserveScroll,
	observeWindowResize,
	unobserveWindowResize,
	observeResize,
	unobserveResize,
	observeIntersection,
	unobserveIntersection,
	observeMediaQuery,
	unobserveMediaQuery,
	cleanupComponentObservers,
} from "./observers.js";

// Methods a component inherits or overrides are not auto-bound. measure() and mutate() are common
// names for a component's own methods, and Gia never calls them itself, so overriding them is fine.
const isExcludedMethod = (name) =>
	(name in BaseComponent.prototype && name !== "measure" && name !== "mutate") || name === "require";
const noop = () => {};
const protoMethodsCache = new WeakMap();
// Refs already warned about, as "Component:ref": the same markup on a page warns once
const mixedRefs = new Set();

/** An unprefixed ref is ignored as soon as a prefixed one of the same name exists. Rarely intended, and hard to spot. */
function warnMixedRef(prefixed, key, el) {
	if (mixedRefs.has(prefixed)) return;
	mixedRefs.add(prefixed);
	console.warn(`Gia: data-ref="${key}" ignored: "${prefixed}" is used too. Prefix all or none.`, el);
}

// One AbortError for every destroyed component. abort() without a reason creates a DOMException
// with a stack trace each time, which costs more than the rest of _destroy() together.
let abortReason;
const _abort = (controller) =>
	controller.abort(abortReason || (abortReason = new DOMException("Gia: component destroyed.", "AbortError")));

const _call = (fn) => fn();

/**
 * Shared by listen() and on(): keeps `off`, which undoes a subscription, until the component is
 * destroyed, and returns a function that undoes it earlier. Gia keeps the list itself instead of
 * handing this.signal to the browser, where a listener with a signal costs several times as much
 * to add and to remove, and a component that never reads this.signal needs no AbortController.
 * @param {AbortSignal} [signal] - the caller's own signal: once it aborts, there is nothing left to undo
 */
function _subscribe(instance, off, signal) {
	const subs = instance._subs || (instance._subs = new Set());
	const remove = () => {
		if (subs.delete(remove)) {
			off();
			signal?.removeEventListener("abort", remove);
		}
	};
	subs.add(remove);
	signal?.addEventListener("abort", remove);
	return remove;
}

/**
 * What every build's BaseComponent has: lifecycle, refs, options, state, listeners and the event bus.
 */
class Core {
	constructor(element, options) {
		this.element = element;
		components.set(this.element, this);
		// The name this instance is mounted as (its data-component value), so "Name:ref" prefixes and
		// error messages match the markup even when a minifier renamed the class
		this._name = element?.getAttribute?.(getAttrs()[1]) || this.constructor.name;
		this._options = this._passedOptions = options || null;
		this._isMounted = false;
		this._autoBindFunctions();
	}

	get isMounted() {
		return this._isMounted;
	}

	get signal() {
		if (!this._abortController) {
			this._abortController = new AbortController();
			if (this._isDestroyed) _abort(this._abortController);
		}
		return this._abortController.signal;
	}

	get ref() {
		return this._ref || (this._isDestroyed ? null : (this._ref = {}));
	}

	set ref(items) {
		this._refSchema = items;
		const root = this.element;
		const [, compAttr, , refAttr, refSel] = getAttrs();
		const out = (this._ref = {});
		let hasSchema;
		for (const k in items) {
			if (hasOwn.call(items, k)) {
				hasSchema = true;
				const v = items[k];
				out[k] = Array.isArray(v) ? (v.length ? v : []) : null;
			}
		}
		const allRefs = root?.firstElementChild && root.querySelectorAll(refSel);
		if (!allRefs?.length) return;

		let priorities;
		// The length is read once: every read of it, like every allRefs[i], is a call into the DOM
		for (let i = 0, length = allRefs.length; i < length; i++) {
			const el = allRefs[i];
			const raw = el.getAttribute(refAttr);
			if (!raw) continue;

			const colon = raw.indexOf(":");
			let key = raw;
			let prio = 0;
			if (colon !== -1) {
				const p = raw.slice(0, colon);
				if ((prio = p === this._name ? 2 : p === this.constructor.name ? 1 : 0)) {
					key = raw.slice(colon + 1);
				}
			}
			// Checked from the parent up: a ref on a child component's own root belongs to this component
			if (!prio && (isInsideNested(el.parentElement, root, compAttr) || (!hasSchema && colon !== -1))) continue;

			let isArr = true;
			if (hasSchema) {
				if (!hasOwn.call(items, key)) continue;
				const v = items[key];
				isArr = Array.isArray(v);
				if (isArr && v.length) continue;
			} else if (key === "__proto__") {
				// 🛡️ SECURITY: a markup ref named "__proto__" would replace the prototype of this.ref
				continue;
			}

			const prev = priorities?.[key] || 0;
			if (prio < prev) {
				if (!prio) warnMixedRef(`${this._name}:${key}`, key, el);
				continue;
			}
			if (prio > prev) {
				const replaced = !prev && hasOwn.call(out, key) && (isArr ? out[key][0] : out[key]);
				if (replaced) warnMixedRef(`${this._name}:${key}`, key, replaced);
				(priorities || (priorities = Object.create(null)))[key] = prio;
				out[key] = isArr ? [el] : el;
			} else if (isArr) {
				hasOwn.call(out, key) ? out[key].push(el) : (out[key] = [el]);
			} else if (out[key] === null) {
				out[key] = el;
			}
		}
	}

	get options() {
		return this._options || (this._options = {});
	}

	set options(defaults) {
		const el = this.element;
		const attrs = getAttrs();
		const res = { ...this._options, ...defaults };

		// Options passed to createInstance() / the constructor win over the component's defaults
		const passed = this._passedOptions;
		for (const key in passed) {
			if (passed[key] !== undefined) res[key] = passed[key];
		}

		// Inspect matching data-[key] or g-[key] HTML attributes
		if (defaults && typeof defaults === "object") {
			const isDefault = attrs[0];
			const prefix = isDefault ? "" : config.get("attrPrefix");
			for (const key in defaults) {
				if (!hasOwn.call(defaults, key)) continue;
				const da = dataAttr(key);
				let attrVal = el.getAttribute(isDefault ? da : prefix + da.slice(4));
				if (attrVal === null && !isDefault) attrVal = el.getAttribute(da);
				if (attrVal !== null) {
					const defVal = defaults[key];
					res[key] =
						typeof defVal === "string"
							? attrVal
							: attrVal === "true" || (attrVal === "" && typeof defVal === "boolean")
							? true
							: attrVal === "false"
							? false
							: attrVal !== "" && !isNaN(Number(attrVal))
							? Number(attrVal)
							: attrVal;
				}
			}
		}

		const optionsFromAttribute = el.getAttribute(attrs[5]);
		if (optionsFromAttribute) {
			// ⚡ BOLT OPTIMIZATION: Avoid JSON.parse in try/catch if it's clearly not JSON
			const trimmedStr = optionsFromAttribute.trim();
			const first = trimmedStr[0];
			if (first === "{" || first === "[") {
				try {
					const parsed = JSON.parse(trimmedStr);
					if (parsed && typeof parsed === "object") {
						if (hasOwn.call(parsed, "__proto__")) delete parsed.__proto__;
						Object.assign(res, parsed);
					}
				} catch (e) {
					console.error(`Gia: Bad options JSON for "${this._name}": ${e.message}`);
				}
			}
		}

		this._options = res;
	}

	get state() {
		return this._state || (this._state = {});
	}

	set state(state) {
		console.warn("Gia: use setState().");
		this._state = state;
	}

	_callHook(fn, label) {
		try {
			return fn.call(this);
		} catch (err) {
			console.error(`Gia: Error in ${label} for "${this._name}".`, err);
		}
	}

	_load() {
		// Idempotent: createInstance() mounts, and code written before it did calls _load() again
		if (this.element && !this._isDestroyed && !this._isMounted) {
			this._isMounted = true;
			// Not in the constructor: subclass fields do not exist yet there, and a handler must not run
			// while require() is still pending
			if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) this._callHook(this._gia_bindActions, "data-action binding");
			this._mountCleanup = this._callHook(this.mount, "mount");
			// stateChange() never runs before mount(): report changes that were held back
			releaseHeldStateChanges(this);
		}
	}

	/**
	 * Tears the instance down. Part of the cross-bundle lifecycle protocol (name is reserved
	 * from mangling), so it may be called by another Gia bundle on the page.
	 * @param {boolean} [skipUnmount] - true when the instance never finished constructing
	 */
	_destroy(skipUnmount) {
		// unmount() mirrors mount(): skipped when mount() never ran (e.g. destroyed while require()
		// was pending, or the constructor failed)
		const wasMounted = this._isMounted;
		this._isMounted = false;
		this._isDestroyed = true;

		// Listeners and subscriptions go first, like the signal: none of them runs during unmount()
		if (this._abortController) _abort(this._abortController);
		this._subs?.forEach(_call);
		this._subs = null;
		if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) unbindActions(this);

		if (typeof this._mountCleanup === "function") {
			this._callHook(this._mountCleanup, "mount cleanup");
			this._mountCleanup = null;
		}

		if (wasMounted && !skipUnmount) {
			this._callHook(this.unmount, "unmount");
		}

		cleanupComponentState(this);
		cleanupComponentObservers(this);

		// ⚡ BOLT OPTIMIZATION: Aggressively clear refs and element to assist GC
		this._ref = null;
		this._refSchema = null;
		if (this.element) {
			components.delete(this.element);
			this.element = null;
		}
	}

	mount() {
		// Implemented by component subclasses
	}

	unmount() {
		// Implemented by component subclasses
	}

	getRef(ref, prefixed = false) {
		return `[${getAttrs()[3]}="${prefixed ? `${this._name}:` : ""}${ref}"]`;
	}

	setState(changes) {
		enqueueSetState(this, changes);
	}

	_flushStateChanges() {
		flushStateChanges(this);
	}

	stateChange(stateChanges) {
		return stateChanges;
	}

	/** Like the global measure(), but `fn` is skipped when the component is destroyed by then. */
	measure(fn) {
		return this._schedule(measure, fn);
	}

	/** Like the global mutate(), but `fn` is skipped when the component is destroyed by then. */
	mutate(fn) {
		return this._schedule(mutate, fn);
	}

	_schedule(enqueue, fn) {
		const task = () => {
			if (!this._isDestroyed) fn.call(this);
		};
		task.fn = fn; // clear(fn) finds it, like tasks scheduled with a context
		return enqueue(task);
	}

	listen(target, event, handler, options) {
		if (typeof target === "string" && typeof event === "function") {
			options = handler;
			handler = event;
			event = target;
			target = this.element;
		}

		// Like delegate(): always return a cleanup function, so callers can call it unconditionally
		const signal = options?.signal;
		if (this._isDestroyed || signal?.aborted || !target?.addEventListener || typeof handler !== "function") return noop;

		target.addEventListener(event, handler, options);
		return _subscribe(this, () => target.removeEventListener(event, handler, options), signal);
	}

	delegate(selector, event, handler, options) {
		if (!this.element || !selector) return noop;
		const method = typeof handler === "function" ? handler : this[handler];
		if (typeof method !== "function") return noop;

		const isOnce = options?.once;
		const delegatedOpts = isOnce ? { ...options, once: false } : options;

		const remove = this.listen(
			this.element,
			event,
			(e) => {
				const target = e.target?.closest?.(selector);
				if (target && this.element?.contains(target)) {
					if (isOnce) remove();
					e.delegateTarget = target;
					method.call(this, e, target);
				}
			},
			delegatedOpts,
		);
		return remove;
	}

	find(selector) {
		return this.element?.querySelector(selector) ?? null;
	}

	findAll(selector) {
		return this.element ? [...this.element.querySelectorAll(selector)] : [];
	}

	updateRefs() {
		this.ref = this._refSchema || {};
		this._gia_bindActions();
	}

	/**
	 * Binds data-action elements that are not bound yet and releases removed ones. Part of the
	 * cross-bundle protocol (name is reserved from mangling): autoMount calls it on the components
	 * whose markup changed, whichever bundle they come from. Does nothing before mount: _load()
	 * binds everything that is in the markup by then.
	 */
	_gia_bindActions() {
		if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) {
			if (this._isMounted) {
				autoBindActions(this, (name) => isExcludedMethod(name) || this[name] === BaseComponent.prototype[name]);
			}
		}
	}

	emit(event, data) {
		eventbus.emit(event, data);
	}

	on(event, handler, options) {
		const signal = options?.signal;
		if (this._isDestroyed || signal?.aborted) return noop;
		let entry = handler;
		if (!options) {
			// A listener of its own: the bus finds it in one step when this subscription is removed,
			// also when many components listen for the same event with the same function
			entry = (data) => handler(data);
			entry._gia_handler = handler;
		}
		// A bus created by an older Gia bundle returns nothing
		return _subscribe(this, eventbus.on(event, entry, options) || (() => eventbus.off(event, entry)), signal);
	}

	channel(namespace) {
		return createChannel(this, namespace, eventbus);
	}

	toggleClass(target, className, condition = null) {
		if (typeof target === "string" && typeof className !== "string") {
			return this._classAction(this.element, target, toggleClass, className ?? null);
		}
		return this._classAction(target, className, toggleClass, condition);
	}

	addClass(target, className) {
		return this._classAction(target, className, addClass);
	}

	removeClass(target, className) {
		return this._classAction(target, className, removeClass);
	}

	// (className) targets the root element; (selector, className) a descendant; (node, className) a node
	_classAction(target, className, fn, cond) {
		if (className === undefined) {
			className = target;
			target = this.element;
		} else if (typeof target === "string") {
			target = this.find(target);
		}
		if (target) fn(target, className, cond);
		return target;
	}

	_autoBindFunctions() {
		const proto = Object.getPrototypeOf(this);
		let methods = protoMethodsCache.get(proto);

		if (!methods) {
			methods = [];
			// Walk the whole prototype chain (B extends A extends Component) so inherited methods
			// are bound too. The most-derived definition of a name decides whether it is a method,
			// so a getter overriding an inherited method is never invoked here.
			const seen = new Set();
			let current = proto;
			while (current && current !== BaseComponent.prototype && current !== Object.prototype) {
				const names = Object.getOwnPropertyNames(current);
				// ⚡ BOLT OPTIMIZATION: Avoid Array.filter to eliminate closure allocation on component init
				for (let i = 0; i < names.length; i++) {
					const method = names[i];
					if (seen.has(method)) continue;
					seen.add(method);
					if (!isExcludedMethod(method) && !method.startsWith("_")) {
						const fn = Object.getOwnPropertyDescriptor(current, method)?.value;
						if (typeof fn === "function") {
							methods.push(method, fn);
						}
					}
				}
				current = Object.getPrototypeOf(current);
			}
			protoMethodsCache.set(proto, methods);
		}

		// Bind the cached methods directly without prototype lookup per iteration
		for (let i = 0; i < methods.length; i += 2) {
			this[methods[i]] = methods[i + 1].bind(this);
		}
	}
}

/**
 * Observers and script loading. The nano build leaves the class out, so its components do not have
 * these methods.
 */
class WithObservers extends Core {
	observeScroll(callback) {
		observeScroll(this, callback);
	}

	unobserveScroll(callback) {
		unobserveScroll(this, callback);
	}

	observeWindowResize(callback) {
		observeWindowResize(this, callback);
	}

	unobserveWindowResize(callback) {
		unobserveWindowResize(this, callback);
	}

	observeResize(element, callback) {
		observeResize(this, element, callback);
	}

	unobserveResize(element, callback) {
		unobserveResize(this, element, callback);
	}

	observeIntersection(element, callback, options) {
		observeIntersection(this, element, callback, options);
	}

	unobserveIntersection(element, callback) {
		unobserveIntersection(this, element, callback);
	}

	observeMediaQuery(query, callback) {
		return observeMediaQuery(this, query, callback);
	}

	unobserveMediaQuery(query, callback) {
		unobserveMediaQuery(this, query, callback);
	}

	loadScript(scriptId, globalName) {
		return loadScript(scriptId, globalName);
	}

	loadStyle(styleId) {
		return loadStyle(styleId);
	}
}

/**
 * Base Component class providing core lifecycle, refs, options, observers, and state.
 */
const BaseComponent = typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__ ? Core : WithObservers;

// Non-enumerable brand used by loadComponents to tell Gia component classes apart from
// arbitrary functions (see brand.js).
Object.defineProperty(BaseComponent.prototype, GIA_COMPONENT, { value: true });

export default BaseComponent;
