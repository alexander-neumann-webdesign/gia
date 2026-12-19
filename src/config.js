
class Config {
	// Assigned in the constructor, not as a class field: the build target lowers class fields
	// to a defineProperty helper that every bundle would otherwise carry
	constructor() {
		this._options = {
			attrPrefix: "data", // data-component="HelloWorld"
			autoMountComponents: false, // Use MutationObserver to automatically mount/unmount components
			autoBindActions: false, // Automatically bind actions using data-action attributes
		};
	}

	set(name, value) {
		this._options[name] = value;
	}

	get(name) {
		return this._options[name];
	}
}

// Shared by every Gia bundle on the page (globalThis is the window in browsers)
const configInstance = globalThis.__gia_config__ || (globalThis.__gia_config__ = new Config());

export const hasOwn = Object.prototype.hasOwnProperty;

/**
 * True when `el` is inside a nested component beneath `root`.
 * Direct children of `root` return false immediately; deeper nodes walk `parentElement`
 * instead of running a full-subtree querySelector("[data-component]") or closest().
 */
export function isInsideNested(el, root, compAttr) {
	if (el.parentElement === root) return false;
	for (let p = el; p && p !== root; p = p.parentElement) {
		if (p.hasAttribute(compAttr)) return true;
	}
	return false;
}

let _cachedPrefix;
let _attrs;

/**
 * Returns cached attribute names and selectors for the active attrPrefix as a compact tuple:
 * [isDefault, compAttr, compSel, refAttr, refSel, optAttr, mntAttr, actAttr?, actSel?]
 */
export function getAttrs() {
	const p = configInstance.get("attrPrefix");
	if (p !== _cachedPrefix) {
		_cachedPrefix = p;
		const d = p === "data";
		const c = `${p}-component`;
		const r = `${p}-ref`;
		if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) {
			const a = `${p}-action`;
			_attrs = [d, c, `[${c}]`, r, `[${r}]`, `${p}-options`, `${p}-mount`, a, d ? "[data-action]" : `[${a}],[data-action]`];
		} else {
			_attrs = [d, c, `[${c}]`, r, `[${r}]`, `${p}-options`, `${p}-mount`];
		}
	}
	return _attrs;
}

export default configInstance;
