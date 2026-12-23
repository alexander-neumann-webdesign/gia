import { getAttrs, isInsideNested } from "./config.js";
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

function _bindElement(el, isRoot, instance, excludedMethods, compAttr, actionAttr, isDefault) {
	if (!isRoot && el.parentElement !== instance.element && isInsideNested(el, instance.element, compAttr)) {
		return; // Action belongs to a nested child component
	}

	let actionString = el.getAttribute(actionAttr);
	if (actionString === null && !isDefault) {
		actionString = el.getAttribute("data-action");
	}
	if (!actionString) return;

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
				const guarded = m.prevent || m.stop || m.self || m.outside || keyFilter;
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
						if (m.outside && e?.target && el.contains(e.target)) return;
						if (keyFilter && e) {
							const k = e.key;
							if (keyFilter === "Space" ? k !== " " && k !== "Space" && k !== "Spacebar" : k !== keyFilter) return;
						}
						if (m.prevent) e?.preventDefault?.();
						if (m.stop) e?.stopPropagation?.();
						if (m.outside && m.once) targetEl.removeEventListener(eventName, handler, opts);
						run(e);
					};
					handler.cancel = run.cancel;
				}

				const sig = instance.signal;
				const onceOpt = m.once && !m.outside;
				if (onceOpt || m.passive || m.capture || sig) {
					opts = { once: !!onceOpt, passive: !!m.passive, capture: !!m.capture };
					if (sig) opts.signal = sig;
				}

				targetEl.addEventListener(eventName, handler, opts);
				(instance._boundActions || (instance._boundActions = [])).push(targetEl, eventName, handler, opts);
			} else {
				console.warn(`Method "${method}" not found, is restricted, or is not a function in component.`);
			}
		}
	}
}

/**
 * Parses and binds data-action attributes on elements inside the component.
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

	// Check if root element itself defines an action
	if (root.hasAttribute(actionAttr) || (!isDefault && root.hasAttribute("data-action"))) {
		_bindElement(root, true, instance, excludedMethods, compAttr, actionAttr, isDefault);
	}

	if (root.firstElementChild === null) return;
	const actionElements = root.querySelectorAll(attrs[8]);
	const length = actionElements.length;

	// ⚡ BOLT OPTIMIZATION: Use standard for loop to avoid NodeList iteration overhead
	for (let i = 0; i < length; i++) {
		_bindElement(actionElements[i], false, instance, excludedMethods, compAttr, actionAttr, isDefault);
	}
}
