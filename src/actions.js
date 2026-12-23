import config, { getAttrs, isInsideNested } from "./config.js";
import { debounce, throttle } from "./utils.js";

const KEY_MODS = {
	enter: "Enter",
	esc: "Escape",
	escape: "Escape",
	space: "Space",
	tab: "Tab",
	up: "ArrowUp",
	down: "ArrowDown",
	left: "ArrowLeft",
	right: "ArrowRight",
};

function _bindElement(el, instance, excludedMethods, compAttr, actionAttr, isDefault) {
	const boundActions = instance._boundActions || (instance._boundActions = new Map());
	// Already bound, or the action belongs to a nested child component (its root included)
	if (boundActions.has(el) || isInsideNested(el, instance.element, compAttr)) return;

	let actionString = el.getAttribute(actionAttr);
	if (actionString === null && !isDefault) {
		actionString = el.getAttribute("data-action");
	}
	if (!actionString) return;

	const bound = []; // [target, event, handler, options, ...]
	boundActions.set(el, bound);

	let i = 0;
	const aLen = actionString.length;
	// ⚡ BOLT OPTIMIZATION: Zero-allocation whitespace scan (handles spaces, tabs, and newlines)
	while (i < aLen) {
		while (i < aLen && actionString.charCodeAt(i) <= 32) i++;
		const startIndex = i;
		while (i < aLen && actionString.charCodeAt(i) > 32) i++;

		if (i > startIndex) {
			const pair = actionString.slice(startIndex, i);
			const arrowIndex = pair.indexOf("->");
			const sepIndex = arrowIndex !== -1 ? arrowIndex : pair.indexOf(":");
			const eventStr = sepIndex !== -1 ? pair.slice(0, sepIndex) : pair;
			const method = sepIndex !== -1 ? pair.slice(sepIndex + (arrowIndex !== -1 ? 2 : 1)) : undefined;

			if (
				method &&
				typeof instance[method] === "function" &&
				!method.startsWith("_") &&
				!excludedMethods(method)
			) {
				let eventName = eventStr;
				const m = {};
				let debounceWait = null;
				let throttleWait = null;
				let keyFilter = null;

				if (eventStr.includes(".")) {
					const parts = eventStr.split(".");
					eventName = parts[0];
					for (let p = 1; p < parts.length; p++) {
						const mod = parts[p];
						const isDeb = mod.startsWith("debounce");
						if ((isDeb || mod.startsWith("throttle")) && (mod.length === 8 || mod[8] === "-")) {
							const dashed = mod[8] === "-";
							const raw = dashed ? mod.slice(9) : parts[p + 1] ?? "";
							const num = raw !== "" ? Number(raw) : NaN;
							const wait = isNaN(num) ? (isDeb ? 200 : 100) : (!dashed && p++, num);
							if (isDeb) debounceWait = wait;
							else throttleWait = wait;
						} else {
							const k = mod.startsWith("arrow-") ? mod.slice(6) : mod;
							if (k in KEY_MODS) keyFilter = KEY_MODS[k];
							else m[mod] = true;
						}
					}
				}

				const targetEl = m.outside && typeof document !== "undefined" ? document : el;
				const filtered = m.self || m.outside || keyFilter;
				const guarded = filtered || m.prevent || m.stop;
				let run = guarded ? (e) => instance[method](e) : instance[method];
				if (debounceWait !== null) run = debounce(run, debounceWait);
				else if (throttleWait !== null) run = throttle(run, throttleWait);

				let handler = run;
				let opts;

				if (guarded) {
					// Runs for every event, outside debounce/throttle: preventDefault() only works during
					// dispatch, and filtered events must not replace or delay a pending call
					handler = (e) => {
						if (m.self && e && e.target !== el) return;
						// An element that left the page has no outside, even if it has not been released yet
						if (m.outside && (!el.isConnected || (e?.target && el.contains(e.target)))) return;
						if (keyFilter && e) {
							const k = e.key;
							if (keyFilter === "Space" ? k !== " " && k !== "Space" && k !== "Spacebar" : k !== keyFilter) return;
						}
						if (m.prevent) e?.preventDefault?.();
						if (m.stop) e?.stopPropagation?.();
						if (filtered && m.once) targetEl.removeEventListener(eventName, handler, opts);
						run(e);
					};
					handler.cancel = run.cancel;
				}

				const sig = instance.signal;
				// With a filter, native once would be used up by the first event the filter rejects
				const onceOpt = m.once && !filtered;
				if (onceOpt || m.passive || m.capture || sig) {
					opts = { once: !!onceOpt, passive: !!m.passive, capture: !!m.capture };
					if (sig) opts.signal = sig;
				}

				targetEl.addEventListener(eventName, handler, opts);
				bound.push(targetEl, eventName, handler, opts);
			} else {
				console.warn(`Method "${method}" not found, is restricted, or is not a function in component.`);
			}
		}
	}
}

function _unbind(bound) {
	for (let i = 0; i < bound.length; i += 4) {
		const handler = bound[i + 2];
		const opts = bound[i + 3];
		// On destroy the component signal has already removed the listener
		if (!opts?.signal?.aborted) bound[i].removeEventListener(bound[i + 1], handler, opts);
		// Drop pending .debounce/.throttle invocations so they never fire afterwards
		handler.cancel?.();
	}
}

/** Removes every listener autoBindActions() added for `instance`. */
export function unbindActions(instance) {
	instance._boundActions?.forEach(_unbind);
	instance._boundActions = null;
}

/**
 * Parses and binds data-action attributes on elements inside the component. Can be called again
 * after the DOM changed: only new elements are bound, and elements that left the component (or are
 * inside a nested component now) are released.
 * Format: data-action="click->handleClick mouseenter->handleHover"
 * Modifiers: data-action="submit.prevent->handleSubmit click.stop->handleClick click.once->handleOnce"
 * @param {object} instance - The component instance
 * @param {Function} excludedMethods - Predicate returning true for method names that cannot be bound
 */
export function autoBindActions(instance, excludedMethods) {
	if (typeof __GIA_MINI__ !== "undefined" && __GIA_MINI__) return;

	const attrs = getAttrs();
	const isDefault = attrs[0];
	const compAttr = attrs[1];
	const actionAttr = attrs[7];
	const root = instance.element;
	if (!root || !config.get("autoBindActions")) return;

	const boundActions = instance._boundActions;
	boundActions?.forEach((bound, el) => {
		if (!root.contains(el) || isInsideNested(el, root, compAttr)) {
			_unbind(bound);
			boundActions.delete(el);
		}
	});

	// Check if root element itself defines an action
	if (root.hasAttribute(actionAttr) || (!isDefault && root.hasAttribute("data-action"))) {
		_bindElement(root, instance, excludedMethods, compAttr, actionAttr, isDefault);
	}

	if (root.firstElementChild === null) return;
	const actionElements = root.querySelectorAll(attrs[8]);
	const length = actionElements.length;

	// ⚡ BOLT OPTIMIZATION: Use standard for loop to avoid NodeList iteration overhead
	for (let i = 0; i < length; i++) {
		_bindElement(actionElements[i], instance, excludedMethods, compAttr, actionAttr, isDefault);
	}
}
