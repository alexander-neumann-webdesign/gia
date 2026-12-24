import { nanoUnsupported } from "./nanoUnsupported.js";
/**
 * Centralized observers: Scroll, Window Resize, ResizeObserver, IntersectionObserver and
 * matchMedia. Eliminates duplicate listener overhead and layout thrashing across components.
 *
 * Every feature is a "registry": a shared map of key -> Set of subscriptions (key is window, an
 * element, or a media query), with `start(key)` run when the first subscription for a key arrives
 * and `stop(key)` when the last one leaves. Each component also lists its own subscriptions in
 * instance._obs, so a single generic routine handles unobserving and teardown for all features.
 */

// ⚡ BOLT OPTIMIZATION: payload objects and the single-entry array are reused on every
// dispatch, so high-frequency callbacks (scroll, resize) allocate nothing.
const _scrollPayload = { scroll: 0, velocity: 0 };
const _resizePayload = { width: 0, height: 0 };
const _entryArr = [null];

const _win = () => typeof window !== "undefined" && window;

// Subscriptions are numbered in the order they are made
let _lastId = 0;

/**
 * Calls every subscription in `subs` in the order they were made. Matches DOM event semantics when
 * callbacks change the Set during dispatch: one removed before its turn is skipped (a Set does that
 * by itself), one added during dispatch first runs on the next one, and every other callback runs
 * exactly once. A throwing callback is reported and does not stop the others.
 */
function _dispatch(subs, arg, arg2) {
	if (!subs) return;
	const last = _lastId;
	for (const sub of subs) {
		if (sub._id > last) break; // added during this dispatch, like all that follow
		try {
			(0, sub._run)(arg, arg2);
		} catch (e) {
			console.error(e);
		}
	}
}

/**
 * @param {Function} start - (key) => void, first subscription for key
 * @param {Function} stop - (key) => void, last subscription for key removed
 * @param {boolean} [weak] - key subscriptions by element in a WeakMap
 */
function _registry(start, stop, weak) {
	return { _subs: weak ? new WeakMap() : new Map(), _start: start, _stop: stop };
}

/**
 * A native observer reports an element's current state only once, after observe(). A callback that
 * joins an element the shared observer has already reported gets that first call from a one-shot
 * observer of its own, so it behaves as if it had its own observer and its entry is up to date.
 */
function _late(Observer, options) {
	return (el, run) => {
		const observer = new Observer((entries) => {
			observer.disconnect();
			run(entries);
		}, options);
		observer.observe(el);
	};
}

// A subscription is listed under its key and on its component: search the shorter of both lists
const _shorter = (instance, subs) => (instance._obs.size < subs.size ? instance._obs : subs);

const _matches = (sub, instance, reg, key, cb) =>
	sub._owner === instance && sub._reg === reg && sub._key === key && (!cb || sub._cb === cb);

/** @param {boolean} [once] - intersections only: unsubscribe when the element is intersecting */
function _observe(instance, reg, key, cb, once) {
	if (instance._isDestroyed) return;
	let subs = reg._subs.get(key);
	if (!subs) {
		reg._subs.set(key, (subs = new Set()));
		reg._start(key);
	}
	if (!instance._obs) instance._obs = new Set();
	// Deduplicated per instance only: several components may share one callback function
	for (const sub of _shorter(instance, subs)) {
		if (_matches(sub, instance, reg, key, cb) && sub._once === once) return;
	}

	const sub = { _owner: instance, _reg: reg, _key: key, _cb: cb, _run: cb, _once: once, _id: ++_lastId };
	if (once) {
		sub._run = (entries) => {
			if (entries.some((entry) => entry.isIntersecting)) _remove(sub);
			cb(entries);
		};
	}
	subs.add(sub);
	instance._obs.add(sub);
	// Skipped when the subscription was removed before the entry arrived
	if (subs._reported) reg._late(key, (entries) => subs.has(sub) && _dispatch([sub], entries));
}

function _remove(sub) {
	const { _reg: reg, _key: key } = sub;
	const subs = reg._subs.get(key);
	sub._owner._obs.delete(sub);
	subs.delete(sub);
	if (!subs.size) {
		reg._subs.delete(key);
		reg._stop(key);
	}
}

/** Removes `cb` (or, when omitted, all of this instance's callbacks) for `key` in `reg`. */
function _unobserve(instance, reg, key, cb) {
	const subs = reg._subs.get(key);
	// Set.forEach allows deleting while it iterates
	if (subs && instance?._obs) {
		_shorter(instance, subs).forEach((sub) => _matches(sub, instance, reg, key, cb) && _remove(sub));
	}
}

// ─── Window scroll ──────────────────────────────────────────────────────────

let globalLenisInstance = null;

function handleGlobalScroll(e) {
	const src = globalLenisInstance || (e && typeof e.scroll === "number" && e);
	_scrollPayload.scroll = src ? src.scroll : window.scrollY;
	_scrollPayload.velocity = src ? src.velocity || 0 : 0;
	_dispatch(scrollRegistry._subs.get(window), _scrollPayload);
}

const scrollRegistry = _registry(
	() => {
		// Not any truthy value: an element with id="lenis" is a window property as well
		if (typeof window.lenis?.on === "function") {
			globalLenisInstance = window.lenis;
			globalLenisInstance.on("scroll", handleGlobalScroll);
		} else {
			window.addEventListener("scroll", handleGlobalScroll, { passive: true });
		}
	},
	() => {
		if (globalLenisInstance) {
			globalLenisInstance.off("scroll", handleGlobalScroll);
			globalLenisInstance = null;
		} else {
			window.removeEventListener("scroll", handleGlobalScroll);
		}
	},
);

export function observeScroll(instance, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return nanoUnsupported("observeScroll");
	if (_win()) _observe(instance, scrollRegistry, window, callback);
}

export function unobserveScroll(instance, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	if (_win()) _unobserve(instance, scrollRegistry, window, callback);
}

// ─── Window resize ──────────────────────────────────────────────────────────

function handleGlobalResize() {
	_resizePayload.width = window.innerWidth;
	_resizePayload.height = window.innerHeight;
	_dispatch(windowResizeRegistry._subs.get(window), _resizePayload);
}

// Every supported browser fires resize when the device rotates (with the new dimensions, unlike
// the deprecated orientationchange event), so one listener covers both.
const windowResizeRegistry = _registry(
	() => window.addEventListener("resize", handleGlobalResize, { passive: true }),
	() => window.removeEventListener("resize", handleGlobalResize),
);

export function observeWindowResize(instance, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return nanoUnsupported("observeWindowResize");
	if (_win()) _observe(instance, windowResizeRegistry, window, callback);
}

export function unobserveWindowResize(instance, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	if (_win()) _unobserve(instance, windowResizeRegistry, window, callback);
}

// ─── Element observers (ResizeObserver / IntersectionObserver) ──────────────

// Routes native observer entries to the callbacks registered for each entry's target
function _dispatchEntries(reg, entries) {
	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i];
		const subs = reg._subs.get(entry.target);
		if (subs) {
			// A ResizeObserver reports nothing for an element without a size until it gets one, and
			// then the shared observer reports it to every callback
			const box = entry.contentRect;
			subs._reported = !box || box.width > 0 || box.height > 0;
			_entryArr[0] = entry;
			_dispatch(subs, _entryArr);
		}
	}
}

// One ResizeObserver shared by every element and component
let globalResizeObserver = null;
const resizeRegistry = _registry(
	(el) => globalResizeObserver.observe(el),
	(el) => globalResizeObserver.unobserve(el),
	true,
);

export function observeResize(instance, element, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return nanoUnsupported("observeResize");
	if (!globalThis.ResizeObserver) return;
	if (!globalResizeObserver) {
		globalResizeObserver = new ResizeObserver((entries) => _dispatchEntries(resizeRegistry, entries));
		resizeRegistry._late = _late(ResizeObserver);
	}
	_observe(instance, resizeRegistry, element, callback);
}

export function unobserveResize(instance, element, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	_unobserve(instance, resizeRegistry, element, callback);
}

// IntersectionObservers are pooled per root + all other observer options: root -> key -> registry
const intersectionPools = new Map();

function _intersectionRegistry(options) {
	const root = options.root || null;
	const key = JSON.stringify([
		options.rootMargin || "0px 0px 0px 0px",
		options.threshold || 0,
		options.scrollMargin,
		options.delay,
		options.trackVisibility,
	]);

	const pool = intersectionPools.get(root) || new Map();
	let reg = pool.get(key);
	if (!reg) {
		let count = 0;
		const observer = new IntersectionObserver((entries) => _dispatchEntries(reg, entries), options);
		reg = _registry(
			(el) => {
				count++;
				// Pooled here and not below: a destroyed component never subscribes, so a registry
				// created for it would stay in the pool forever
				observer.observe(el);
				intersectionPools.set(root, pool.set(key, reg));
			},
			(el) => {
				observer.unobserve(el);
				if (--count === 0) {
					// Last element gone: release the observer and drop the pool entries
					observer.disconnect();
					pool.delete(key);
					if (!pool.size) intersectionPools.delete(root);
				}
			},
			true,
		);
		reg._late = _late(IntersectionObserver, options);
	}
	return reg;
}

export function observeIntersection(instance, element, callback, options) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return nanoUnsupported("observeIntersection");
	if (!globalThis.IntersectionObserver) return;

	const once = !!options?.once;
	const reg = _intersectionRegistry(once ? { ...options, once: undefined } : options || {});

	_observe(instance, reg, element, callback, once);
}

export function unobserveIntersection(instance, element, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	// The element may be observed through several pooled observers (different options)
	intersectionPools.forEach((pool) => pool.forEach((reg) => _unobserve(instance, reg, element, callback)));
}

// ─── Media queries ──────────────────────────────────────────────────────────

const mediaQueryLists = new Map(); // query -> { _mql, _handler }

const mediaQueryRegistry = _registry(
	(query) => {
		const mql = window.matchMedia(query);
		const handler = (e) => _dispatch(mediaQueryRegistry._subs.get(query), e.matches, e);
		mql.addEventListener("change", handler);
		mediaQueryLists.set(query, { _mql: mql, _handler: handler });
	},
	(query) => {
		const item = mediaQueryLists.get(query);
		item._mql.removeEventListener("change", item._handler);
		mediaQueryLists.delete(query);
	},
);

export function observeMediaQuery(instance, query, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) {
		return nanoUnsupported("observeMediaQuery", () => {});
	}
	if (instance?._isDestroyed || !_win()?.matchMedia) return () => {};

	_observe(instance, mediaQueryRegistry, query, callback);

	// Trigger immediately with initial match state
	const mql = mediaQueryLists.get(query)._mql;
	try {
		callback(mql.matches, mql);
	} catch (e) {
		console.error(e);
	}

	// No abort listener needed: _destroy() removes every observer the instance registered
	return () => {
		unobserveMediaQuery(instance, query, callback);
	};
}

export function unobserveMediaQuery(instance, query, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	_unobserve(instance, mediaQueryRegistry, query, callback);
}

// ─── Teardown ───────────────────────────────────────────────────────────────

/**
 * Cleans up all observers registered by a component instance during unmount.
 * @param {object} instance - Component instance
 */
export function cleanupComponentObservers(instance) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	instance._obs?.forEach(_remove);
	instance._obs = null;
}
