import { mutate } from "./scheduler.js";
import { dataAttr } from "./kebab.js";
import { hasOwn } from "./config.js";

/**
 * Batched state updates and attribute syncing.
 *
 * setState() applies changes to instance._state synchronously and collects them per component
 * until the next mutate frame, where data-* attributes are synced and stateChange() is called
 * once with every key that changed during the batch.
 */

let isRafQueued = false;
const dirtyComponents = [];
const globalStateAttributeCache = new Map();

function flushGlobalStateChanges() {
	isRafQueued = false;
	// Only flush components that were dirty when this frame started. setState() called from a
	// stateChange() starts a new batch, flushed in the next frame (a stateChange that always sets
	// state then runs once per frame instead of looping forever inside this one).
	const count = dirtyComponents.length;
	for (let i = 0; i < count; i++) {
		const comp = dirtyComponents[i];
		if (!comp) continue;
		// One failing component must not keep the others from updating
		try {
			comp._flushStateChanges();
		} catch (err) {
			console.error(`Gia: Error in stateChange for "${comp._name}".`, err);
		}
	}
	if (dirtyComponents.length === count) {
		dirtyComponents.length = 0;
	} else {
		dirtyComponents.splice(0, count);
		for (let i = 0; i < dirtyComponents.length; i++) {
			if (dirtyComponents[i]) dirtyComponents[i]._dirtyIdx = i;
		}
	}
}

// Attributes Gia reads itself. Mirroring state onto them would turn the element into another
// component, rebind actions or change refs/options, so those state keys are never mirrored.
const RESERVED_ATTR = /^data-(component|ref|options|action|mount)$/;

// camelCase state key -> data-kebab-case attribute name, or null when reserved (cached)
function _attrName(key) {
	let attrName = globalStateAttributeCache.get(key);
	if (attrName === undefined) {
		attrName = dataAttr(key);
		if (RESERVED_ATTR.test(attrName)) {
			console.warn(`Gia: state "${key}" is not mirrored to ${attrName}, which Gia reserves.`);
			attrName = null;
		}
		globalStateAttributeCache.set(key, attrName);
	}
	return attrName;
}

// Value types that setState mirrors to a data-* attribute
function _isMirrored(value) {
	const type = typeof value;
	return type === "boolean" || type === "string" || type === "number";
}

// ⚡ BOLT OPTIMIZATION: Add to global dirty array with O(1) index tracking for teardown
function _markDirty(instance) {
	instance._dirtyIdx = dirtyComponents.length;
	dirtyComponents.push(instance);
	if (!isRafQueued) {
		isRafQueued = true;
		mutate(flushGlobalStateChanges);
	}
}

/**
 * Starts a batch for `instance`, reporting `payload` to stateChange() when it is flushed.
 * ⚡ Fresh objects per batch: young-gen allocation avoids V8 old-gen write barriers and
 * dictionary-mode transitions caused by reusing objects with `delete`.
 */
function _startBatch(instance, payload) {
	instance._pendingStateChanges = payload;
	// Value each key had when this batch started (null prototype: any key name is safe)
	instance._stateOrigins = Object.create(null);
	_markDirty(instance);
}

/** Sets an attribute, or removes it when `value` is null. */
function _setAttr(el, attrName, value) {
	if (value === null) el.removeAttribute(attrName);
	else el.setAttribute(attrName, value);
}

/** Like _setAttr(), but first keeps the value from the markup for cleanupComponentState(). */
function _mirror(instance, el, attrName, value) {
	const originals = instance._originalAttrs || (instance._originalAttrs = new Map());
	if (!originals.has(attrName)) originals.set(attrName, el.getAttribute(attrName));
	_setAttr(el, attrName, value);
}

/**
 * Batches state changes and queues a render task via the scheduler.
 * @param {object} instance - Component instance
 * @param {object|Function} changes - Key/value state updates or updater function (prevState) => updates
 */
export function enqueueSetState(instance, changes) {
	if (!instance.element || instance._isDestroyed) return;
	const state = instance._state || (instance._state = {});

	if (typeof changes === "function") {
		changes = changes(state);
	}
	if (!changes) return;

	let pending = instance._pendingStateChanges;
	let origins = instance._stateOrigins;

	for (const key in changes) {
		if (!hasOwn.call(changes, key)) continue;
		const newValue = changes[key];
		const prevValue = state[key];
		if (Object.is(prevValue, newValue)) continue;
		state[key] = newValue;

		if (!pending) {
			// A fresh payload per batch: stateChange() receives it and may keep it
			_startBatch(instance, (pending = {}));
			origins = instance._stateOrigins;
		}

		if (!(key in origins)) {
			origins[key] = prevValue;
		} else if (Object.is(origins[key], newValue)) {
			// Changed and changed back within the same batch (A -> B -> A): nothing to report
			delete pending[key];
			continue;
		}

		pending[key] = newValue;
	}
}

/**
 * Flushes pending state changes to the DOM and calls instance.stateChange()
 * @param {object} instance - Component instance
 */
export function flushStateChanges(instance) {
	const el = instance.element;
	const pending = instance._pendingStateChanges;
	if (!el || !pending) return;

	const origins = instance._stateOrigins;
	let hasChanges = false;

	// Release the batch first: setState() inside stateChange() starts a new one, and an error below
	// cannot leave the instance stuck with a batch that is never flushed again
	instance._pendingStateChanges = null;
	instance._stateOrigins = null;
	instance._dirtyIdx = -1;

	for (const key in pending) {
		hasChanges = true;
		if (typeof __GIA_NANO__ === "undefined" || !__GIA_NANO__) {
			if (key in origins) {
				const attrName = _attrName(key);
				if (attrName !== null) {
					const value = pending[key];
					const origin = origins[key];
					if (_isMirrored(value)) {
						const str = String(value);
						// Same non-NaN primitive type with origin !== value guarantees a changed string:
						// skip the redundant getAttribute() DOM call.
						if (
							(origin !== undefined && typeof origin === typeof value && value === value) ||
							el.getAttribute(attrName) !== str
						) {
							_mirror(instance, el, attrName, str);
						}
					} else if (_isMirrored(origin)) {
						// No longer a primitive (null, undefined, object...): remove the mirrored attribute
						_mirror(instance, el, attrName, null);
					}
				}
			}
		} else {
			break;
		}
	}

	// Every change in the batch was reverted: do not call stateChange() with an empty payload
	if (!hasChanges) return;

	if (!instance._isMounted) {
		// mount() has not run yet (setState() in the constructor while require() is pending):
		// the attributes are synced, but stateChange() waits for mount (see releaseHeldStateChanges)
		instance._heldStateChanges = instance._heldStateChanges
			? Object.assign(instance._heldStateChanges, pending)
			: pending;
		return;
	}
	instance.stateChange(pending);
}

/**
 * Called right after mount(): changes flushed while the instance was not mounted yet are reported
 * to stateChange() in the next frame, together with (and overridden by) any batch pending by then.
 * @param {object} instance - Component instance
 */
export function releaseHeldStateChanges(instance) {
	const held = instance._heldStateChanges;
	if (!held) return;
	instance._heldStateChanges = null;
	if (instance._pendingStateChanges) {
		instance._pendingStateChanges = Object.assign(held, instance._pendingStateChanges);
	} else {
		_startBatch(instance, held);
	}
}

/**
 * Drops any pending state on unmount and gives mirrored attributes back the value they had in the
 * markup, so an instance mounted on the element later does not read old state as its options.
 * @param {object} instance - Component instance
 */
export function cleanupComponentState(instance) {
	const idx = instance._dirtyIdx;
	if (idx >= 0) {
		dirtyComponents[idx] = null;
		instance._dirtyIdx = -1;
	}
	instance._pendingStateChanges = null;
	instance._stateOrigins = null;
	instance._heldStateChanges = null;
	if (typeof __GIA_NANO__ === "undefined" || !__GIA_NANO__) {
		instance._originalAttrs?.forEach((value, attrName) => _setAttr(instance.element, attrName, value));
		instance._originalAttrs = null;
	}
}
