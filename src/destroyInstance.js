import { components } from "./store.js";
import { resolveElement } from "./getComponentFromElement.js";
import { cancelDeferredMount } from "./deferredMount.js";

/**
 * Destroys and removes instance from DOM element
 * @param element: DOM element
 */
export default function destroyInstance(element) {
	if (!element) return;

	// ⚡ BOLT OPTIMIZATION: Inline getComponentFromElement to avoid function call overhead
	// inside the extremely hot autoMount MutationObserver removal loop.
	let instance = components.get(element);

	// Fallback for ID or CSS selector string passing
	if (!instance && typeof element === "string") {
		element = resolveElement(element);
		instance = element && components.get(element);
	}

	// Not mounted yet: a pending data-mount="visible"/"idle" or lazy import() must not mount later
	if (!instance) {
		cancelDeferredMount(element);
	} else {
		const name = instance._name; // read first: unmount() may change anything

		try {
			instance._destroy();
		} catch (err) {
			console.error(`Gia: Error unmounting component "${name}".`, err);
		}

		// _destroy() releases the element itself, unless it failed halfway
		if (instance.element) {
			components.delete(element);
			instance.element = null;
		}
	}
}
