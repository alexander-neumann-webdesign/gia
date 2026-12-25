import { getAttrs } from "./config.js";
import { constructInstance } from "./createInstance.js";
import { components as storeComponents } from "./store.js";
import { isComponentClass } from "./brand.js";
import { deferMount, hasDeferredMount, cancelDeferredMount } from "./deferredMount.js";

/**
 * Creates instances of components without creating duplicates on elements within the context
 * @param components: object of components to load
 * @param context: DOM element
 */

const _prio = (c) => c.constructor._gia_priority ?? c.constructor.priority ?? 0;
const _comparePriority = (a, b) => _prio(b) - _prio(a);

/**
 * Resolves a data-component name to a constructor or loader.
 *
 * The component name comes from markup, so it must never select arbitrary functions:
 * - Entries of the developer-supplied registry may be classes, factories, or lazy loaders,
 *   but values inherited from Object.prototype ("constructor", "toString", ...) are ignored.
 * - The window fallback only accepts Gia component classes. Anything else on window
 *   (setTimeout, stop, print, site or library globals) is never called.
 */
function _resolveComponent(components, name) {
	if (!name) return null;
	if (components) {
		const ctor = components[name];
		if (typeof ctor === "function" && ctor !== Object.prototype[name]) {
			return ctor;
		}
	}
	if (typeof window !== "undefined") {
		let globalCtor;
		try {
			globalCtor = window[name];
		} catch (_e) {
			// Some window getters throw (e.g. storage access in sandboxed frames)
			return null;
		}
		if (isComponentClass(globalCtor)) {
			return globalCtor;
		}
	}
	return null;
}

function _initInstance(element, componentName, cls, initialisedComponents) {
	// constructInstance returns an existing instance for duplicates; never _load() it twice
	if (storeComponents.has(element)) return;
	const instance = constructInstance(element, componentName, cls);
	if (instance) {
		if (initialisedComponents) {
			initialisedComponents.push(instance);
		} else {
			instance._load();
		}
	}
}

function _instantiateOrLoad(element, componentName, ctor, components, initialisedComponents, attrs) {
	// Already mounted (possibly by another bundle) or a deferred mount is in flight.
	// Repeated loadComponents() calls (manual, autoMount, Swup...) must not start a second one.
	if (storeComponents.has(element) || hasDeferredMount(element)) return;

	if (initialisedComponents) {
		// data-mount keeps working with a custom attrPrefix
		const mountAttr = element.getAttribute(attrs[6]) ?? (attrs[0] || element.getAttribute("data-mount"));
		if (mountAttr === "visible" || mountAttr === "idle") {
			deferMount(element, mountAttr, () => {
				if (element.isConnected) {
					_instantiateOrLoad(element, componentName, ctor, components, null, attrs);
				}
			});
			return;
		}
	}

	const proto = ctor.prototype;
	if (
		proto &&
		(proto.mount || // every Gia component class has it
			proto._load ||
			proto.stateChange ||
			Function.prototype.toString.call(ctor).startsWith("class "))
	) {
		_initInstance(element, componentName, ctor, initialisedComponents);
		return;
	}

	let result;
	try {
		result = ctor(element);
	} catch (err) {
		// Without a prototype (arrow function) it is no class but a loader that failed: report its error
		if (proto) _initInstance(element, componentName, ctor, initialisedComponents);
		else console.error(`Failed to create component "${componentName}".`, err);
		return;
	}

	if (typeof result === "function") {
		// Not an assignment, which throws for a frozen registry or a module namespace (import * as ...)
		Reflect.set(components, componentName, result);
		_initInstance(element, componentName, result, initialisedComponents);
	} else if (typeof result?.then === "function") {
		if (typeof __GIA_MINI__ !== "undefined" && __GIA_MINI__) {
			console.warn(`Gia: "${componentName}" is a lazy loader, which needs the full build.`);
			return;
		}
		let mod;
		const mountLoaded = deferMount(element, null, () => {
			if (!element.isConnected || storeComponents.has(element)) return;
			const Resolved = mod?.default || mod?.[componentName] || mod;
			if (typeof Resolved === "function") {
				Reflect.set(components, componentName, Resolved);
				_initInstance(element, componentName, Resolved);
			} else {
				console.warn(`Gia: Lazy loader "${componentName}" returned no component.`);
			}
		});
		result.then(
			(loaded) => {
				mod = loaded;
				mountLoaded(); // no-op when the element's components were removed meanwhile
			},
			(err) => {
				cancelDeferredMount(element, mountLoaded);
				console.error(`Gia: Failed to lazy load component "${componentName}".`, err);
			},
		);
	}
}

// ⚡ BOLT OPTIMIZATION: fast-failing for...in emptiness check, no Object.keys() allocation
function _hasKeys(obj) {
	for (const _k in obj) return true;
	return false;
}

/** Queues one [data-component] element for mounting. Returns 1 if its component resolved. */
function _processElement(element, attrs, components, initialisedComponents) {
	if (storeComponents.has(element)) return 1;
	const componentName = element.getAttribute(attrs[1]);
	const ctor = _resolveComponent(components, componentName);
	if (!ctor) {
		console.warn(`Constructor "${componentName}" not found.`);
		return 0;
	}
	_instantiateOrLoad(element, componentName, ctor, components, initialisedComponents, attrs);
	return 1;
}

/**
 * @param {boolean} [wait] - internal, for data-auto-mount: DOMContentLoaded is still to come, even
 *   if the document is parsed already (deferred and module scripts run in between)
 */
export default function loadComponents(components = {}, context = document.documentElement, wait) {
	// loadComponents(document.querySelector("#missing")) must not mount the whole page instead
	if (components === null && arguments.length < 2) {
		console.warn("Gia: loadComponents(null) ignored, container not found.");
		return;
	}

	// If invoked in <head> while DOM is still loading, automatically defer to DOMContentLoaded
	if (
		typeof document !== "undefined" &&
		(document.readyState === "loading" || (wait && document.readyState !== "complete")) &&
		context === document.documentElement
	) {
		document.addEventListener(
			"DOMContentLoaded",
			() => {
				loadComponents(components, context);
			},
			{ once: true }
		);
		return;
	}

	// Support calling loadComponents(contextElement)
	if (components && (components.nodeType === 1 || components.nodeType === 9)) {
		context = components;
		components = null;
	}

	loadComponentsIn(components, [context]);
}

/**
 * Mounts the components inside several roots (and the roots themselves) as one batch, so
 * priority ordering applies across all of them. Used by autoMount for a whole mutation batch.
 * @param {object} components - component registry (empty: the global registry)
 * @param {Element[]} roots - connected elements; nested or repeated roots are fine
 */
export function loadComponentsIn(components, roots) {
	if (!_hasKeys(components)) {
		components = (typeof window !== "undefined" && window.gia?.components) || {};
	}
	const initialisedComponents = [];
	const attrs = getAttrs();
	const attrName = attrs[1];
	const selector = attrs[2];
	let resolved = 0;

	for (let r = 0; r < roots.length; r++) {
		const context = roots[r];
		if (!context || typeof context.querySelectorAll !== "function") continue;
		const elements = context.querySelectorAll(selector);
		// ⚡ BOLT OPTIMIZATION: Plain loop over the NodeList, no per-call closure allocation
		for (let i = 0, length = elements.length; i < length; i++) {
			resolved += _processElement(elements[i], attrs, components, initialisedComponents);
		}
		// The context element itself is mounted after its descendants
		if (context.nodeType === 1 && context.hasAttribute(attrName)) {
			resolved += _processElement(context, attrs, components, initialisedComponents);
		}
	}

	if (!resolved && !_hasKeys(components)) {
		console.warn("App has no components");
	}

	// Stable sort: components with equal priorities (usually all of them) keep document order
	initialisedComponents.sort(_comparePriority);

	for (let i = 0; i < initialisedComponents.length; i++) {
		initialisedComponents[i]._load();
	}
}
