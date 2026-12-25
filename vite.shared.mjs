import { minify } from "terser";

/**
 * UMD global the factory writes its exports to. The merge footer below moves them onto
 * window.gia, so Rollup never assigns onto window.gia directly.
 */
export const UMD_STAGING_GLOBAL = "__gia_umd__";

/** Capability rank per build tier: when several UMD bundles share a page, the highest wins. */
export const UMD_RANK = { full: 3, mini: 2, nano: 1 };

/**
 * Footer appended to UMD files only. In the browser-global branch the factory has written the
 * exports to globalThis.__gia_umd__; merge them onto globalThis.gia:
 * - a bundle with a higher rank than the current owner replaces every export it provides,
 * - an equal or lower rank only fills in names that are still missing (first wins on ties),
 * so an embedded mini/nano widget can never downgrade a page that already loaded the full build.
 * Registered components (gia.components) are never touched. In the CommonJS/AMD branches the
 * staging global is never set and the footer does nothing.
 */
function umdMergeFooter(rank) {
	return `
;(function (g) {
	var incoming = g.${UMD_STAGING_GLOBAL};
	if (!incoming) return;
	delete g.${UMD_STAGING_GLOBAL};
	var gia = g.gia || (g.gia = {});
	var TIER = Symbol.for("gia.tier");
	var overwrite = ${rank} > (gia[TIER] || 0);
	for (var key in incoming) {
		if (overwrite || !(key in gia)) gia[key] = incoming[key];
	}
	if (overwrite) Object.defineProperty(gia, TIER, { value: ${rank}, configurable: true, writable: true });
})(globalThis);
`;
}

/**
 * Rewrites every `const` declaration to `let`. Both mean the same once the code has compiled, and
 * a single keyword lets Terser join more declarations and gzip better (about 80 bytes).
 * @param {string} code
 * @param {(code: string) => object} parse - returns an ESTree AST, e.g. Rollup's this.parse
 */
function constToLet(code, parse) {
	const starts = [];
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		if (node.type === "VariableDeclaration" && node.kind === "const") starts.push(node.start);
		for (const key in node) walk(node[key]);
	};
	walk(parse(code));
	starts.sort((a, b) => b - a);
	for (const start of starts) code = `${code.slice(0, start)}let${code.slice(start + "const".length)}`;
	return code;
}

/**
 * Custom Terser plugin for Vite library mode.
 *
 * Vite skips whitespace and structural minification for ES module outputs (.mjs)
 * in library mode. This plugin processes all final emitted chunks in generateBundle,
 * applying aggressive multi-pass Terser compression, dead-code elimination,
 * constant folding, and full whitespace stripping.
 */
export function terserPlugin(customOptions = {}) {
	const { umdRank, ...terserOptions } = customOptions;
	customOptions = terserOptions;
	return {
		name: "gia-terser",
		enforce: "post",
		apply: "build",
		async generateBundle(outputOptions, bundle) {
			for (const fileName of Object.keys(bundle)) {
				const chunk = bundle[fileName];
				if (chunk.type === "chunk" && (fileName.endsWith(".mjs") || fileName.endsWith(".js"))) {
					const isModule = fileName.endsWith(".mjs");
					if (outputOptions.format === "umd") {
						if (!umdRank) throw new Error("gia-terser: umdRank is required for UMD builds");
						chunk.code += umdMergeFooter(umdRank);
					}
					const minified = await minify(constToLet(chunk.code, (code) => this.parse(code)), {
						ecma: 2020,
						module: isModule,
						// A UMD file is a classic script, whose top-level variables are globals. With
						// toplevel, Terser takes Rollup's wrapper function apart into such variables,
						// which leaves window.e and window.t behind and overwrites those of the page.
						toplevel: isModule,
						compress: {
							passes: 4,
							unsafe: true,
							unsafe_arrows: true,
							unsafe_methods: true,
							unsafe_comps: true,
							pure_getters: true,
							drop_debugger: true,
							inline: 3,
							reduce_vars: true,
							collapse_vars: true,
							hoist_funs: true,
							// A function that is called in one place stays a function. Moved into its
							// caller, it becomes a closure that is created again on every call, e.g.
							// on each setState(), emit() and mounted element. Costs about 0.1 kB.
							reduce_funcs: false,
							typeofs: false,
							...customOptions.compress,
						},
						format: {
							// Chromium (136+) compiles every function of a file that starts with this
							// comment while the file loads, off the main thread, instead of one by one
							// when each is first called. Nearly all of Gia runs on the first mount, so
							// a page spends about a third less script time on loading and mounting.
							// Other browsers read it as a comment.
							preamble: "//# allFunctionsCalledOnLoad",
							comments: false,
							wrap_func_args: false,
							ascii_only: true,
							...customOptions.format,
						},
						mangle: {
							toplevel: isModule,
							...customOptions.mangle,
						},
					});
					if (minified?.code) {
						chunk.code = minified.code;
					}
				}
			}
		},
	};
}

/**
 * Private properties of component instances and BaseComponent.prototype, in rough order of use.
 * They share the object with the fields and methods of the component's author, so they must not
 * become a plain letter: `this.w = width` in a component would overwrite Gia's own `w`. They are
 * named _0, _1, ... instead. tests/private-names.spec.js fails when a new one is missing here.
 */
const INSTANCE_PROPS = [
	"_isMounted",
	"_isDestroyed",
	"_options",
	"_state",
	"_ref",
	"_obs",
	"_subs",
	"_abortController",
	"_pendingStateChanges",
	"_stateOrigins",
	"_heldStateChanges",
	"_callHook",
	"_classAction",
	"_schedule",
	"_refSchema",
	"_mountCleanup",
	"_boundActions",
	"_originalAttrs",
	"_passedOptions",
	"_flushStateChanges",
	"_autoBindFunctions",
	"_requireStarted",
];

/**
 * Shared esbuild options for fast AST-level property mangling.
 *
 * Mangled names differ between build tiers and versions, so every property that one bundle
 * reads or calls on an object created by ANOTHER bundle must be reserved:
 * - global singleton handles (__gia_*__) and the UMD staging global (__gia_umd__)
 * - the instance lifecycle protocol used by loadComponents/destroyInstance/createInstance
 *   (_load, _destroy), the one autoMount calls when markup changes (_gia_bindActions), plus _name and the static _gia_priority
 * - shared event bus state that a full bundle adopts from a mini bus (_listeners), the
 *   once-wrapper lookup on user handlers (_wrappedHandlers), and what a listener's wrapper carries:
 *   its handler (_onceHandler, or _gia_handler) and how to let go of its signal (_gia_detach)
 * - the in-flight promise cached on <script>/<link> tags by loadScript/loadStyle (_loadPromise)
 */
export const sharedEsbuildOptions = {
	mangleProps: /^_/,
	reserveProps: /^(__gia_umd__|__gia_component__|_gia_component|__gia_scheduler__|__gia_store__|__gia_eventbus__|__gia_config__|__gia_automount__|__gia_deferred__|_gia_priority|_name|_load|_destroy|_gia_bindActions|_listeners|_wrappedHandlers|_onceHandler|_gia_handler|_gia_detach|_loadPromise)$/,
	mangleCache: Object.fromEntries(INSTANCE_PROPS.map((name, i) => [name, `_${i.toString(36)}`])),
	mangleQuoted: false,
	legalComments: "none",
};

/**
 * Shared Rollup options for library builds.
 * UMD exports go to a fresh staging object (extend: false); umdMergeFooter merges them onto
 * globalThis.gia by build tier.
 */
export const sharedRollupOptions = {
	output: {
		extend: false,
		exports: "named",
		compact: true,
		generatedCode: {
			constBindings: true,
		},
	},
};

