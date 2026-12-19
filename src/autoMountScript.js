/**
 * True when the <script> tag that loaded this bundle carries data-auto-mount.
 * - Classic scripts (the UMD builds): document.currentScript is that tag while it runs.
 * - ES modules have no currentScript. Only a module tag that loads this tier's Gia ESM file counts,
 *   so the attribute on any other script (another Gia bundle's tag, an unrelated library's, or the
 *   app bundle that imports Gia) never switches this copy on.
 * @param {string} tier - "full", "mini" or "nano"
 */
export function requestedAutoMount(tier) {
	if (typeof document === "undefined") return false;
	const own = document.currentScript;
	if (own) return own.hasAttribute("data-auto-mount");
	const suffix = `/gia.${tier}.mjs`;
	const tags = document.querySelectorAll("script[type=module][data-auto-mount][src]");
	for (let i = 0; i < tags.length; i++) {
		if (tags[i].src.split(/[?#]/)[0].endsWith(suffix)) return true;
	}
	return false;
}
