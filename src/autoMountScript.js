/**
 * The <script> tag that loaded this bundle, if it carries data-auto-mount, otherwise a falsy value.
 * - Classic scripts (the UMD builds): document.currentScript is that tag while it runs.
 * - ES modules have no currentScript. Only a module tag that loads this tier's Gia ESM file counts,
 *   so the attribute on any other script (another Gia bundle's tag, an unrelated library's, or the
 *   app bundle that imports Gia) never switches this copy on.
 * @param {string} tier - "full", "mini" or "nano"
 */
export function autoMountTag(tier) {
	const own = document.currentScript;
	return own
		? own.hasAttribute("data-auto-mount") && own
		: document.querySelector(`script[type=module][data-auto-mount][src*="gia.${tier}.mjs"]`);
}
