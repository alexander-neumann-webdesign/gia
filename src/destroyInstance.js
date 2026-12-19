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
	if (!instance && element && typeof element === "object") {
		cancelDeferredMount(element);
	}

	if (instance) {
		const name = instance._name || "Unknown";

		const hasDestroy = typeof instance._destroy === "function";
		try {
			if (hasDestroy) instance._destroy();
			else instance.unmount();
		} catch (err) {
			console.error(`Gia: Error unmounting component "${name}".`, err);
		}

		// DOM CLEANUP: BaseComponent._destroy() already removes from store and nulls instance.element.
		if (!hasDestroy || instance.element) {
			components.delete(element);
			instance.element = null;
		}
	}
}
