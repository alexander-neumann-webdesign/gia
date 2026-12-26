import { getAttrs } from "./config.js";
import destroyInstance from "./destroyInstance.js";

/**
 * Removes instances of components on elements within the context
 * @param context: DOM element
 */

export default function removeComponents(context = document.documentElement) {
	// Defensive handling if called as removeComponents(components, context)
	if (context && typeof context.querySelectorAll !== "function" && arguments.length > 1) {
		context = arguments[1];
	}

	if (typeof context?.querySelectorAll !== "function") {
		// null is fine, a querySelector() without a match. With a selector, everything would stay mounted unnoticed.
		if (context) console.warn("Gia: removeComponents() needs an element, got:", context);
		return;
	}

	const attrs = getAttrs();
	const components = context.querySelectorAll(attrs[2]);

	// ⚡ BOLT OPTIMIZATION: Reverse traversal unmounts leaf/nested components before parents (bottom-up teardown)
	for (let i = components.length - 1; i >= 0; i--) {
		destroyInstance(components[i]);
	}

	if (context.nodeType === 1 && context.hasAttribute(attrs[1])) {
		destroyInstance(context);
	}
}
