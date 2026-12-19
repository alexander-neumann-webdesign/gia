// camelCase key -> "data-kebab-case", e.g. "autoPlay" -> "data-auto-play"
const cache = new Map();

/**
 * Converts a camelCase option or state key directly to its cached "data-kebab-case" attribute name.
 * Keys come from a component's option defaults and state, a small set that repeats per instance.
 * @param {string} key
 * @returns {string}
 */
export function dataAttr(key) {
	let name = cache.get(key);
	if (!name) {
		cache.set(key, (name = `data-${key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`));
	}
	return name;
}
