import { nanoUnsupported } from "./nanoUnsupported.js";
/**
 * Centralized observers: Scroll, Window Resize, ResizeObserver, IntersectionObserver and
 * matchMedia. Eliminates duplicate listener overhead and layout thrashing across components.
 *
 * Every feature is a "registry": a shared map of key -> [callback, instance, ...] (key is window,
 * an element, or a media query), with `start(key)` run when the first callback for a key arrives and
 * `stop(key)` when the last one leaves. Each component instance records what it registered in
 * instance._obs (Map registry -> Map key -> callbacks), so a single generic routine handles
 * per-component unobserving and teardown for all features.
 */


// ⚡ BOLT OPTIMIZATION: payload objects and the single-entry array are reused on every
// dispatch, so high-frequency callbacks (scroll, resize) allocate nothing.
const _scrollPayload = { scroll: 0, velocity: 0 };
const _resizePayload = { width: 0, height: 0 };
const _entryArr = [null];

const _win = () => typeof window !== "undefined" && window;
const _get = (map, key, make) => {
	let v = map.get(key);
	if (!v) map.set(key, (v = make()));
	return v;
};

// Dispatches in progress, flattened as [callbacks, nextIndex, end, ...]. Dispatches nest when a
// callback synchronously triggers another one (e.g. dispatches a resize event).
const _active = [];

/**
 * Calls every callback in `cbs` ([callback, instance, ...]) in registration order. Matches DOM
 * event semantics when callbacks change the list during dispatch: a callback removed before its turn is skipped, one
 * added during dispatch first runs on the next one, and every other callback runs exactly once.
 * A throwing callback is reported and does not stop the others.
 */
function _dispatch(cbs, arg, arg2) {
	if (!cbs || !cbs.length) return;
	const slot = _active.length;
	_active.push(cbs, 0, cbs.length);
	while (_active[slot + 1] < _active[slot + 2]) {
		const i = _active[slot + 1];
		_active[slot + 1] += 2;
		try {
			(0, cbs[i])(arg, arg2);
		} catch (e) {
			console.error(e);
		}
	}
	_active.length = slot;
}

/** Removes `instance`'s `cb` from a registry's callbacks, keeping any dispatch over them in step. */
function _removeCallback(cbs, cb, instance) {
	if (!cbs) return;
	let idx = 0;
	while (idx < cbs.length && (cbs[idx] !== cb || cbs[idx + 1] !== instance)) idx += 2;
	if (idx >= cbs.length) return;
	cbs.splice(idx, 2);
	for (let i = 0; i < _active.length; i += 3) {
		if (_active[i] !== cbs) continue;
		if (idx < _active[i + 1]) _active[i + 1] -= 2; // already called: later callbacks shift down
		if (idx < _active[i + 2]) _active[i + 2] -= 2; // was due in this dispatch
	}
}

/**
 * @param {Function} start - (key) => void, first callback registered for key
 * @param {Function} stop - (key) => void, last callback removed for key
 * @param {boolean} [weak] - key callbacks by element in a WeakMap
 */
function _registry(start, stop, weak) {
	return { _cbs: weak ? new WeakMap() : new Map(), _start: start, _stop: stop };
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

function _observe(instance, reg, key, cb) {
	if (instance?._isDestroyed) return;
	let cbs = reg._cbs.get(key);
	if (!cbs) {
		reg._cbs.set(key, (cbs = []));
		reg._start(key);
	}
	const perKey = _get(instance._obs || (instance._obs = new Map()), reg, () => new Map());
	const list = _get(perKey, key, () => []);
	// Deduplicated per instance only: several components may share one callback function
	if (list.indexOf(cb) === -1) {
		list.push(cb);
		cbs.push(cb, instance);
		// Skipped when the callback was removed before the entry arrived
		if (cbs._reported) reg._late(key, (entries) => list.includes(cb) && _dispatch([cb, instance], entries));
	}
}

/** Removes `cb` (or, when omitted, all of this instance's callbacks) for `key` in `reg`. */
function _unobserve(instance, reg, key, cb) {
	const perKey = instance?._obs?.get(reg);
	const list = perKey?.get(key);
	if (!list) return;
	const cbs = reg._cbs.get(key);

	for (let i = 0; i < list.length; ) {
		// _wrapped: an internal wrapper (observeIntersection once) registered for `cb`
		if (!cb || list[i] === cb || list[i]._wrapped === cb) {
			_removeCallback(cbs, list[i], instance);
			list.splice(i, 1);
			if (cb) break;
		} else i++;
	}

	if (!list.length) {
		perKey.delete(key);
		if (!perKey.size) instance._obs.delete(reg);
	}
	if (cbs && !cbs.length) {
		reg._cbs.delete(key);
		reg._stop(key);
	}
}

// ─── Window scroll ──────────────────────────────────────────────────────────

let globalLenisInstance = null;

function handleGlobalScroll(e) {
	const src = globalLenisInstance || (e && typeof e.scroll === "number" && e);
	_scrollPayload.scroll = src ? src.scroll : window.scrollY;
	_scrollPayload.velocity = src ? src.velocity || 0 : 0;
	_dispatch(scrollRegistry._cbs.get(window), _scrollPayload);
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
	_dispatch(windowResizeRegistry._cbs.get(window), _resizePayload);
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
		const cbs = reg._cbs.get(entry.target);
		if (cbs) {
			// A ResizeObserver reports nothing for an element without a size until it gets one, and
			// then the shared observer reports it to every callback
			const box = entry.contentRect;
			cbs._reported = !box || box.width > 0 || box.height > 0;
			_entryArr[0] = entry;
			_dispatch(cbs, _entryArr);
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
	if (!_win()?.ResizeObserver) return;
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

	const pool = _get(intersectionPools, root, () => new Map());
	let reg = pool.get(key);
	if (!reg) {
		let count = 0;
		const observer = new IntersectionObserver((entries) => _dispatchEntries(reg, entries), options);
		reg = _registry(
			(el) => {
				count++;
				observer.observe(el);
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
		reg._intersection = true;
		reg._late = _late(IntersectionObserver, options);
		pool.set(key, reg);
	}
	return reg;
}

export function observeIntersection(instance, element, callback, options) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return nanoUnsupported("observeIntersection");
	if (!_win()?.IntersectionObserver) return;

	const once = options?.once;
	const reg = _intersectionRegistry(once ? { ...options, once: undefined } : options || {});

	let actualCallback = callback;
	if (once) {
		// Observing the same callback again must not add a second wrapper (plain callbacks are
		// deduplicated by identity; each once wrapper is a new function)
		if (instance._obs?.get(reg)?.get(element)?.some((cb) => cb._wrapped === callback)) return;
		actualCallback = (entries) => {
			if (entries.some((entry) => entry.isIntersecting)) unobserveIntersection(instance, element, actualCallback);
			callback(entries);
		};
		actualCallback._wrapped = callback;
	}

	_observe(instance, reg, element, actualCallback);
}

export function unobserveIntersection(instance, element, callback) {
	if (typeof __GIA_NANO__ !== "undefined" && __GIA_NANO__) return;
	// The element may be observed through several pooled observers (different options). _unobserve
	// deletes from this Map while it is iterated, which Map.forEach allows.
	instance?._obs?.forEach((_perKey, reg) => {
		if (reg._intersection) _unobserve(instance, reg, element, callback);
	});
}

// ─── Media queries ──────────────────────────────────────────────────────────

const mediaQueryLists = new Map(); // query -> { _mql, _handler }

const mediaQueryRegistry = _registry(
	(query) => {
		const mql = window.matchMedia(query);
		const handler = (e) => _dispatch(mediaQueryRegistry._cbs.get(query), e.matches, e);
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
	// _unobserve deletes from both Maps while they are iterated, which Map.forEach allows
	instance._obs?.forEach((perKey, reg) => {
		perKey.forEach((_list, key) => _unobserve(instance, reg, key));
	});
	instance._obs = null;
}
