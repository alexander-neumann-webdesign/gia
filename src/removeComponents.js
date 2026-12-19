import { getAttrs } from "./config.js";
import destroyInstance from "./destroyInstance.js";

/**
 * Removes instances of components on elements within the context
 * @param context: DOM element
 */

export default function removeComponents(context = document.documentElement) {
	// Defensive handling if called as removeComponents(components, context)
	if (
		context &&
		typeof context.querySelectorAll !== "function" &&
		arguments[1] &&
		typeof arguments[1].querySelectorAll === "function"
	) {
		context = arguments[1];
	}

	if (!context || typeof context.querySelectorAll !== "function") return;

	const attrs = getAttrs();
	const components = context.querySelectorAll(attrs[2]);

	// ⚡ BOLT OPTIMIZATION: Reverse traversal unmounts leaf/nested components before parents (bottom-up teardown)
	for (let i = components.length - 1; i >= 0; i--) {
		destroyInstance(components[i]);
	}

	if (context && context.nodeType === 1 && context.hasAttribute(attrs[1])) {
		destroyInstance(context);
	}
}
