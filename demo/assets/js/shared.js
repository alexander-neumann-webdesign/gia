/**
 * Turns the chosen options into code. Used twice, so the page that is built and the page that is
 * running can't disagree: by scripts/demo.mjs in Node, and by demo.js in the browser.
 */
(() => {
	const isObject = (value) => value !== null && typeof value === "object";
	const isEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

	const escapeAttribute = (value) =>
		String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

	/** What has to be written down: the values that differ from the component's defaults. */
	const changedOptions = (fields, values) => {
		const changed = {};
		for (const key in fields) {
			if (key in values && !isEqual(values[key], fields[key].default)) changed[key] = values[key];
		}
		return changed;
	};

	/** Fills in `{{options}}` and the placeholders of single values, e.g. `{{position}}`. */
	const renderHtml = (template, options, values = {}) => {
		const json = JSON.stringify(options).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;");
		return template
			.replace(/(\s*)\{\{options\}\}/g, (match, space) => (json === "{}" ? "" : `${space}data-options='${json}'`))
			.replace(/\{\{(\w+)\}\}/g, (match, key) => (key in values ? escapeAttribute(values[key]) : match));
	};

	/** The markup as it is shown: without the paths of the demo and without the items that only repeat. */
	const cleanHtml = (html) =>
		html
			.replace(/\.\.\/assets\//g, "")
			.replace(/([ \t]*)<!--more-->[\s\S]*?<!--\/more-->/g, "$1<!-- … -->")
			.trim();

	const phpValue = (value) => {
		if (value === null) return "null";
		if (typeof value === "string") return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
		if (!isObject(value)) return String(value);
		const isList = Array.isArray(value);
		const entries = Object.entries(value).map(([key, item]) => `${isList ? "" : `'${key}' => `}${phpValue(item)}`);
		return `[${entries.join(", ")}]`;
	};

	const PHP_OPTIONS = /^\$options = \[(?:\n([\s\S]*?)\n)?\];/m;

	/**
	 * Writes the options into the `$options = […];` of a template, and the attributes into variables of
	 * the same name. Entries that PHP has to work out itself (`$locations`, `admin_url(…)`) stay.
	 */
	const renderPhp = (source, options, attributes = {}) => {
		let code = source.replace(PHP_OPTIONS, (match, body = "") => {
			const entries = new Map();
			for (const [, key, expression] of body.matchAll(/^\t'(\w+)'\s*=> (.+),$/gm)) {
				if (/^\$|^\w+\(/.test(expression)) entries.set(key, expression);
			}
			for (const key in options) {
				if (!entries.has(key)) entries.set(key, phpValue(options[key]));
			}
			if (!entries.size) return "$options = [];";
			const width = Math.max(...[...entries.keys()].map((key) => key.length)) + 2;
			const lines = [...entries].map(([key, value]) => `\t${`'${key}'`.padEnd(width)} => ${value},`);
			return `$options = [\n${lines.join("\n")}\n];`;
		});
		for (const key in attributes) {
			const name = key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
			code = code.replace(new RegExp(`^(\\$${name}\\s*= )('.*?'|[\\d.]+);`, "m"), (match, start) => `${start}${phpValue(attributes[key])};`);
		}
		return code;
	};

	/** Puts the chosen values into the custom properties, in the SCSS that is shown as well as in the CSS. */
	const renderStyles = (css, styles = {}) => {
		for (const name in styles) {
			css = css.replace(new RegExp(`(${name}:\\s*)[^;}]+`), (match, start) => `${start}${styles[name]}`);
		}
		return css;
	};

	/** The same component for a bundler: imports instead of the global, and a name that survives minifying. */
	const toModule = (code, name) => {
		const names = new Set();
		const body = code.replace(/\bgia\.(\w+)/g, (match, key) => {
			names.add(key);
			return key;
		});
		const list = [...names].sort((a, b) => a.localeCompare(b, "en"));
		return `import { ${list.join(", ")} } from "gia";\n\n${body}`
			.replace(new RegExp(`^class ${name} `, "m"), `export default class ${name} `)
			.replace(new RegExp(`^register\\(${name}(?:, \\{ (.+?) \\})?\\);`, "m"), (match, options) => {
				return `register(${name}, { name: "${name}"${options ? `, ${options}` : ""} });`;
			});
	};

	/** Whether everything that was typed into a search field is there, in any order. */
	const matches = (text, query) => query.toLowerCase().split(/\s+/).every((word) => text.includes(word));

	/** How much of a slider is filled. The value may lie outside of its range, if it was typed in. */
	const getFill = ({ min, max }, value) => `${Math.round(Math.min(1, Math.max(0, (value - min) / (max - min))) * 1000) / 10}%`;

	globalThis.giaDemo = {
		getFill, matches, isEqual, escapeAttribute, changedOptions, renderHtml, cleanHtml, renderPhp, renderStyles, toModule,
	};
})();
