/**
 * The listener entry off(event, handler) removes: a once() wrapper registered for `handler`
 * while one is still in `list`, else `handler` itself.
 * - handler._wrappedHandlers[event] names the latest wrapper (also read by older Gia bundles).
 *   The lookup is consumed either way, so a wrapper that is no longer listed (e.g. a once() that
 *   fired in another bundle) can never shadow a plain listener for the same handler.
 * - Every wrapper also points back at its handler (_onceHandler), so when the same handler was
 *   registered with once() more than once, each off() finds the next remaining wrapper.
 * Both property names are reserved from mangling: wrappers are shared by every bundle.
 */
function _target(list, event, handler) {
	const wrapped = handler._wrappedHandlers;
	const wrapper = wrapped && wrapped[event];
	if (wrapper) {
		delete wrapped[event];
		if (list.indexOf(wrapper) !== -1) return wrapper;
	}
	for (let i = 0; i < list.length; i++) {
		if (list[i] && list[i]._onceHandler === handler) return list[i];
	}
	return handler;
}

/**
 * The object handlers receive: the caller's object tagged with the event name (documented as
 * `event._name`), or a new { _name } object for a missing or primitive payload. A frozen or
 * sealed payload cannot be tagged and is passed through as is instead of throwing.
 */
function _payload(eventObject, event) {
	if (!eventObject || typeof eventObject !== "object") return { _name: event };
	if (eventObject._name !== event) {
		try {
			eventObject._name = event;
		} catch (_e) {
			// not extensible / read-only _name
		}
	}
	return eventObject;
}

// Tracks AbortSignal cleanups per listener array ([actual, cancel, ...]) so direct
// off(event, handler) / off(event) detaches the abort listener and deactivates the unsub handle.
const _signals = new WeakMap();
let _inRemove = false;

function _detachSignal(list, actual, cancel) {
	const entries = _signals.get(list);
	if (!entries) return;
	for (let i = 0; i < entries.length; i += 2) {
		if (cancel ? entries[i + 1] === cancel : entries[i] === actual) {
			entries[i + 1]();
			entries.splice(i, 2);
			break;
		}
	}
}

// Like DOM events: a throwing listener is reported and does not stop the others or the emitter
function _runList(list, payload, event) {
	for (let i = 0, len = list.length; i < len; i++) {
		const cb = list[i];
		if (!cb) continue;
		try {
			cb(payload);
		} catch (err) {
			console.error(`Gia: Error in "${event}" listener.`, err);
		}
	}
}

// once() options as on() takes them
const _once = (options) => (options && typeof options === "object" ? { ...options, once: true } : true);

export function createChannel(target, namespace, offBus = target) {
	const prefix = namespace.endsWith(":") ? namespace : `${namespace}:`;
	return {
		emit: (e, d) => target.emit(prefix + e, d),
		on: (e, fn, o) => target.on(prefix + e, fn, o),
		once: (e, fn, o) => target.on(prefix + e, fn, _once(o)),
		off: (e, fn) => offBus.off(prefix + e, fn),
	};
}

function _syncWildcards(bus) {
	let count = 0;
	const prefixes = [];
	const all = bus._listeners;
	for (const event in all) {
		const list = all[event];
		if (list.length && event.includes("*")) {
			count += list.length;
			const l = event.length - 1;
			if (l > 0 && event[l] === "*" && (event[l - 1] === ":" || event[l - 1] === ".")) {
				const p = event.slice(0, l);
				let pos = prefixes.length;
				// Keep shorter prefixes first ("a:*" before "a:b:*")
				while (pos > 0 && prefixes[pos - 2].length > l) pos -= 2;
				prefixes.splice(pos, 0, p, list);
			}
		}
	}
	bus._hasWildcards = count;
	bus._wildPrefixes = prefixes;
}

/**
 * Lightweight event emitter used by the Mini build, and the base of the full EventBus (which adds
 * wildcard dispatch on top of it).
 *
 * Dispatch follows DOM event semantics without allocating: a listener removed during an emit is
 * skipped if its turn has not come yet, and one added during an emit first runs on the next one.
 * While any emit is in progress (_depth > 0), off() sets entries to null instead of splicing, and
 * the arrays that got holes are compacted once the outermost emit has finished.
 */
class MiniEventBus {
	constructor() {
		this._listeners = Object.create(null);
		this._depth = 0;
		this._dirty = [];
	}

	/** Compacts arrays that received holes during a re-entrant off() once emitting finishes. */
	_compact() {
		const dirty = this._dirty;
		for (let d = 0; d < dirty.length; d++) {
			const list = dirty[d];
			let w = 0;
			for (let i = 0; i < list.length; i++) {
				if (list[i]) list[w++] = list[i];
			}
			list.length = w;
		}
		dirty.length = 0;
	}

	/** Removes entry `idx` of `list`: in place now, or as a hole while an emit may be iterating it. */
	_removeAt(list, idx) {
		const entry = list[idx];
		if (entry && !_inRemove) _detachSignal(list, entry);
		if (this._depth > 0) {
			list[idx] = null;
			this._dirty.push(list);
		} else {
			list.splice(idx, 1);
		}
	}

	emit(event, eventObject) {
		const list = this._listeners[event];
		if (!list || !list.length) return;
		this._depth++;
		try {
			_runList(list, _payload(eventObject, event), event);
		} finally {
			if (--this._depth === 0 && this._dirty.length) this._compact();
		}
	}

	/** Adds a listener and returns a function that removes it. */
	on(event, handler, options) {
		const isObj = options && typeof options === "object";
		const once = isObj ? !!options.once : !!options;
		const signal = isObj ? options.signal : null;
		if (signal && signal.aborted) return () => {};

		let actual = handler;
		let active = true;
		const wrapped = once && (handler._wrappedHandlers || (handler._wrappedHandlers = Object.create(null)));
		const list = this._listeners[event] || (this._listeners[event] = []);
		const cancel = signal && (() => {
			active = false;
			signal.removeEventListener("abort", remove);
		});
		const remove = () => {
			if (!active) return;
			active = false;
			if (cancel) _detachSignal(list, actual, cancel);
			_inRemove = true;
			try {
				this.off(event, actual);
			} finally {
				_inRemove = false;
			}
			if (wrapped && wrapped[event] === actual) delete wrapped[event];
		};
		if (once) {
			actual = (d) => {
				remove();
				handler(d);
			};
			actual._onceHandler = handler;
			wrapped[event] = actual;
		}
		list.push(actual);
		if (signal) {
			signal.addEventListener("abort", remove, { once: true });
			let entries = _signals.get(list);
			if (!entries) _signals.set(list, (entries = []));
			entries.push(actual, cancel);
		}
		// Calls the public off(), so it keeps working after a full bundle upgrades this bus
		return remove;
	}

	once(event, handler, options) {
		return this.on(event, handler, _once(options));
	}

	/** Removes one listener, or every listener of `event` when `handler` is omitted. Returns how many. */
	off(event, handler) {
		const list = this._listeners[event];
		if (!list) return 0;
		if (!handler) {
			let removed = 0;
			for (let i = list.length - 1; i >= 0; i--) {
				if (list[i]) {
					this._removeAt(list, i);
					removed++;
				}
			}
			return removed;
		}
		const idx = list.indexOf(_target(list, event, handler));
		if (idx === -1) return 0;
		this._removeAt(list, idx);
		return 1;
	}

	channel(namespace) {
		return createChannel(this, namespace);
	}
}

/**
 * Full event bus: adds wildcard listeners ("*" for every event, "prefix:*" / "prefix.*" for a
 * namespace) to MiniEventBus.
 */
class EventBus extends MiniEventBus {
	constructor() {
		super();
		this._hasWildcards = 0;
		this._wildPrefixes = [];
	}

	_compact() {
		super._compact();
		if (this._hasWildcards || this._wildPrefixes.length) _syncWildcards(this);
	}

	emit(event, eventObject) {
		if (!this._hasWildcards) return super.emit(event, eventObject);
		const handlers = this._listeners[event];
		const prefixes = this._wildPrefixes;
		const pLen = prefixes.length;
		const globalHandlers = this._listeners["*"];
		let payload;
		this._depth++;
		try {
			if (handlers && handlers.length) {
				_runList(handlers, (payload = _payload(eventObject, event)), event);
			}
			for (let i = 0; i < pLen; i += 2) {
				if (event.startsWith(prefixes[i])) {
					const ph = prefixes[i + 1];
					if (ph.length) _runList(ph, payload || (payload = _payload(eventObject, event)), event);
				}
			}
			if (globalHandlers && globalHandlers.length) {
				_runList(globalHandlers, payload || (payload = _payload(eventObject, event)), event);
			}
		} finally {
			if (--this._depth === 0 && this._dirty.length) this._compact();
		}
	}

	on(event, handler, options) {
		const signal = options && typeof options === "object" ? options.signal : null;
		const isWild = event.includes("*") && !(signal && signal.aborted);
		const unsub = super.on(event, handler, options);
		if (isWild) {
			if (this._depth) {
				this._hasWildcards++;
				this._dirty.push(this._listeners[event]);
			} else {
				_syncWildcards(this);
			}
		}
		return unsub;
	}

	off(event, handler) {
		const removed = super.off(event, handler);
		if (removed && event.includes("*")) {
			if (this._depth) this._hasWildcards = Math.max(0, this._hasWildcards - removed);
			else _syncWildcards(this);
		}
		return removed;
	}
}

const EventBusClass =
	typeof __GIA_MINI__ !== "undefined" && __GIA_MINI__ ? MiniEventBus : EventBus;

let eventbusInstance = globalThis.__gia_eventbus__;

if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) {
	const FULL_BUS = Symbol.for("gia.eventbus.full");
	if (!EventBus.prototype[FULL_BUS]) {
		Object.defineProperty(EventBus.prototype, FULL_BUS, { value: true });
	}
	if (eventbusInstance && !eventbusInstance[FULL_BUS] && eventbusInstance._listeners) {
		// A mini bundle created the shared bus first. Upgrade that same object in place so
		// wildcard listeners work page-wide: every bundle already holds a reference to it, and the
		// listener map (event -> handler array) has the same shape in both implementations.
		// The mini bundle's own fields carry its own mangled names, which may equal names of the
		// full bundle's methods and would shadow them: keep only the shared listener map
		for (const key of Object.keys(eventbusInstance)) {
			if (key !== "_listeners") delete eventbusInstance[key];
		}
		Object.setPrototypeOf(eventbusInstance, EventBus.prototype);
		eventbusInstance._depth = 0;
		eventbusInstance._dirty = [];
		_syncWildcards(eventbusInstance);
	}
}

if (!eventbusInstance) {
	eventbusInstance = globalThis.__gia_eventbus__ = new EventBusClass();
}

export default eventbusInstance;
