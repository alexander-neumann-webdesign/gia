import { observeIntersection, cleanupComponentObservers } from "./observers.js";

/**
 * Deferred mounts: data-mount="visible" / "idle" and lazy import() loaders that are in flight.
 *
 * Shared across every Gia bundle on the page via globalThis.__gia_deferred__ so two bundles never
 * double-mount a deferred element and one bundle's removeComponents()/destroyInstance() can cancel
 * another bundle's pending mount and release its IntersectionObserver.
 */

const _shared = globalThis.__gia_deferred__ || (globalThis.__gia_deferred__ = { tokens: new WeakMap(), count: 0 });
const _tokens = _shared.tokens;

// Start mounting shortly before an element scrolls into view
const VISIBLE_OPTIONS = { rootMargin: "200px" };

// Nano build only: it has no shared observers (observers.js), so it brings its own
// IntersectionObserver for every data-mount="visible" element, released when nothing is waiting
let _visibleObserver = null;
let _visibleCount = 0;

function _onIntersect(entries) {
	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i];
		if (!entry.isIntersecting) continue;
		const token = _tokens.get(entry.target);
		if (token && token._visible) token();
	}
}

function _scheduleIdle(fn) {
	const idle = globalThis.requestIdleCallback;
	idle ? idle(fn) : setTimeout(fn, 50);
}

/** True while `element` has a deferred mount that has neither run nor been cancelled. */
export function hasDeferredMount(element) {
	return _shared.count > 0 && _tokens.has(element);
}

/**
 * Registers a deferred mount for `element` and returns its token.
 * @param {Element} element
 * @param {string|null} mode - "visible" or "idle" start it automatically; otherwise the caller
 *   calls the returned token itself (e.g. once a lazy import() resolves)
 * @param {Function} fn - runs at most once, unless the mount is cancelled first
 * @returns {Function} token
 */
export function deferMount(element, mode, fn) {
	const token = () => {
		if (_tokens.get(element) !== token) return; // cancelled or superseded
		_release(element, token);
		fn();
	};
	// Public unmangled cancel hook so another bundle can release this bundle's observer too
	token.cancel = () => _release(element, token);
	if (!_tokens.has(element)) _shared.count++;
	_tokens.set(element, token);

	if (mode === "visible") {
		if (typeof IntersectionObserver === "undefined") {
			token();
		} else if (typeof __GIA_NANO__ === "undefined" || !__GIA_NANO__) {
			// The token subscribes like a component does
			observeIntersection(
				token,
				element,
				(entries) => {
					if (entries.some((entry) => entry.isIntersecting)) token();
				},
				VISIBLE_OPTIONS,
			);
		} else {
			token._visible = true;
			if (!_visibleObserver) {
				_visibleObserver = new IntersectionObserver(_onIntersect, VISIBLE_OPTIONS);
			}
			_visibleCount++;
			_visibleObserver.observe(element);
		}
	} else if (mode === "idle") {
		_scheduleIdle(token);
	}
	return token;
}

function _release(element, token) {
	if (_tokens.delete(element)) _shared.count--;
	if (typeof __GIA_NANO__ === "undefined" || !__GIA_NANO__) {
		cleanupComponentObservers(token);
	} else if (token._visible) {
		token._visible = false;
		_visibleObserver.unobserve(element);
		if (--_visibleCount === 0) {
			_visibleObserver.disconnect();
			_visibleObserver = null;
		}
	}
}

/**
 * Cancels the deferred mount of `element`, if any.
 * @param {Element} element
 * @param {Function} [only] - cancel only if this token is still the registered one
 */
export function cancelDeferredMount(element, only) {
	const token = _shared.count && _tokens.get(element);
	if (token && (!only || token === only)) {
		if (typeof token.cancel === "function") token.cancel();
		else _release(element, token);
	}
}
