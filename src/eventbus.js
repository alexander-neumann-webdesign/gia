/**
 * Where the listener entry that off(event, handler) removes is in `list`, or -1: a once()
 * registration of `handler` while there is one, else its first registration.
 * - handler._wrappedHandlers[event] names the latest once() wrapper (also read by older Gia bundles).
 *   The lookup is consumed either way, so a wrapper that is no longer listed (e.g. a once() that
 *   fired in another bundle) can never shadow a plain listener for the same handler.
 * - Every wrapper also points back at its handler: _onceHandler for once(), _gia_handler for a
 *   permanent listener with a signal or of a component.
 * These names are reserved from mangling: listeners are shared by every bundle.
 */
function _target(list, event, handler) {
	// A wrapper is listed once and nothing wraps it. Searched from the end, where the listeners of
	// the components that are destroyed first (the last ones in the document) are.
	if (handler._onceHandler || handler._gia_handler) return list.lastIndexOf(handler);
	const wrapped = handler._wrappedHandlers;
	const wrapper = wrapped && wrapped[event];
	if (wrapper) {
		delete wrapped[event];
		const index = list.indexOf(wrapper);
		if (index !== -1) return index;
	}
	let first = -1;
	for (let i = 0; i < list.length; i++) {
		const entry = list[i];
		if (entry) {
			if (entry._onceHandler === handler) return i;
			if (first < 0 && (entry === handler || entry._gia_handler === handler)) first = i;
		}
	}
	return first;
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
 * off() sets entries to null, as an emit may be iterating the list. The holes are closed right away,
 * or once the outermost emit has finished if one is in progress (_depth > 0).
 */
class MiniEventBus {
	constructor() {
		this._listeners = Object.create(null);
		this._depth = 0;
		this._dirty = [];
	}

	/** Closes the holes a re-entrant off() left in the lists of these events once emitting finishes. */
	_compact() {
		for (const event of this._dirty) this._prune(event);
		this._dirty = [];
	}

	/** Drops the holes in the list of `event`, and the list itself when nothing is left in it. */
	_prune(event) {
		const list = (this._listeners[event] || []).filter(Boolean);
		if (list.length) this._listeners[event] = list;
		else delete this._listeners[event];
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

		let entry = handler;
		let active = true;
		const wrapped = once && (handler._wrappedHandlers || (handler._wrappedHandlers = Object.create(null)));
		const list = this._listeners[event] || (this._listeners[event] = []);
		// Calls the public off(), so it keeps working after a full bundle upgrades this bus
		const remove = () => {
			if (!active) return;
			active = false;
			this.off(event, entry);
			if (wrapped && wrapped[event] === entry) delete wrapped[event];
		};
		// With a signal, a wrapper of its own ties the listener to that signal, even when the same
		// handler is registered more than once
		if (once || signal) {
			entry = (d) => {
				if (once) remove();
				handler(d);
			};
			if (once) {
				entry._onceHandler = handler;
				wrapped[event] = entry;
			} else {
				entry._gia_handler = handler;
			}
			if (signal) {
				signal.addEventListener("abort", remove, { once: true });
				entry._gia_detach = () => signal.removeEventListener("abort", remove);
			}
		}
		list.push(entry);
		return remove;
	}

	once(event, handler, options) {
		return this.on(event, handler, _once(options));
	}

	/** Removes one listener, or every listener of `event` when `handler` is omitted. Returns how many. */
	off(event, handler) {
		const list = this._listeners[event];
		if (!list) return 0;
		// All of them, or one registration of `handler`
		const at = handler ? _target(list, event, handler) : 0;
		let removed = 0;
		for (let i = at, end = handler ? at + 1 : list.length; i >= 0 && i < end; i++) {
			const entry = list[i];
			if (entry) {
				entry._gia_detach?.();
				list[i] = null;
				removed++;
			}
		}
		if (removed) {
			if (this._depth) this._dirty.push(event);
			// No emit is going through the list, and it has no other holes: close this one in place
			else if (handler && list.length > 1) list.splice(at, 1);
			else delete this._listeners[event];
		}
		return removed;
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
				this._dirty.push(event);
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
