/** The HTML of the overview, of a component's page, and of the preview that is embedded in it. */

import "../assets/js/shared.js";
import { aiContext } from "./reference.mjs";
import { vignette, vignetteDefs } from "./vignettes.mjs";

const { escapeAttribute, changedOptions, renderHtml, cleanHtml, renderPhp, getFill } = globalThis.giaDemo;

const REPOSITORY = "https://github.com/alexander-neumann-webdesign/gia";
const THEME_KEY = "gia-demo-theme";

const escapeText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const words = (name) => name.replace(/([a-z])([A-Z])/g, "$1 $2");
const json = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

const icon = (paths) =>
	`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ICONS = {
	menu: icon(`<path d="M4 6h16M4 12h16M4 18h16"/>`),
	sun: icon(`<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>`),
	moon: icon(`<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>`),
	phone: icon(`<rect x="7" y="3" width="10" height="18" rx="2"/>`),
	tablet: icon(`<rect x="4" y="3" width="16" height="18" rx="2"/>`),
	full: icon(`<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>`),
	replay: icon(`<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5"/>`),
	open: icon(`<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>`),
	copy: icon(`<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1"/>`),
	check: icon(`<path d="M5 13l4.5 4.5L19 7"/>`),
	arrow: icon(`<path d="M5 12h14M13 6l6 6-6 6"/>`),
	search: icon(`<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>`),
	github: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.160 19.490c.5.090.680-.220.680-.480v-1.700c-2.780.600-3.370-1.340-3.370-1.340-.450-1.160-1.110-1.470-1.110-1.470-.910-.620.070-.600.070-.600 1 .070 1.530 1.030 1.530 1.030.890 1.530 2.340 1.090 2.910.830.090-.650.350-1.090.630-1.340-2.220-.250-4.550-1.110-4.550-4.940 0-1.090.390-1.980 1.030-2.680-.100-.250-.450-1.270.100-2.650 0 0 .840-.270 2.750 1.020a9.560 9.560 0 0 1 5 0c1.910-1.290 2.750-1.020 2.750-1.020.550 1.380.200 2.400.100 2.650.640.700 1.030 1.590 1.030 2.680 0 3.840-2.340 4.690-4.570 4.930.360.310.680.920.680 1.850V21c0 .270.180.580.690.480A10 10 0 0 0 12 2z"/></svg>`,
	undo: icon(`<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>`),
};

/** Before the first paint, so the page doesn't flash in the wrong colours. The switch itself is the ThemeToggle example. */
const themeScript = `<script>
	(() => {
		let theme;
		try { theme = localStorage.getItem("${THEME_KEY}"); } catch {}
		document.documentElement.dataset.theme = theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
	})();
</script>`;

const head = ({ title, description, base }) => `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(title)}</title>
<meta name="description" content="${escapeAttribute(description)}">
${themeScript}
<link rel="preload" href="${base}assets/fonts/geist-variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/css/demo.css">`;

const themeToggle = `<button type="button" class="icon-button theme-toggle" data-component="ThemeToggle" data-storage-key="${THEME_KEY}" aria-label="Switch between light and dark">${ICONS.sun}${ICONS.moon}</button>`;

const scripts = (base, examples = []) => `<script src="${base}../dist/gia.full.umd.js"></script>
${["ThemeToggle", ...examples].map((name) => `<script src="${base}../examples/${name}.js"></script>`).join("\n")}
<script src="${base}assets/js/shared.js"></script>
<script src="${base}assets/js/demo.js"></script>`;

const header = ({ base, hasSidebar }) => `<header class="bar">
	<a class="brand" href="${base}index.html">Gia<span>Examples</span></a>
	<div class="bar__links">
		<a href="${REPOSITORY}/blob/master/docs/readme.md">Documentation</a>
		<a class="icon-button" href="${REPOSITORY}" aria-label="Gia on GitHub" title="GitHub">${ICONS.github}</a>
		${themeToggle}
		${hasSidebar ? `<button type="button" class="icon-button bar__menu" popovertarget="navigation" aria-label="All components">${ICONS.menu}</button>` : ""}
	</div>
</header>`;

const searchField = `<label class="search">
		${ICONS.search}
		<span class="visually-hidden">Find a component</span>
		<input type="search" data-ref="search" placeholder="Find a component" autocomplete="off" spellcheck="false">
		<kbd aria-hidden="true">/</kbd>
	</label>`;

const searchText = (category, component, ...more) => escapeAttribute([component.name, words(component.name), category.name, component.keywords, ...more].join(" ").toLowerCase());

const navigation = ({ categories, base, current }) => `<nav class="sidebar" id="navigation" popover data-component="DemoNavigation" aria-label="Components">
	${searchField}
	<div class="sidebar__list" data-ref="list">
${categories
	.map(
		(category) => `		<div class="sidebar__group" data-ref="group">
			<h2>${escapeText(category.name)}</h2>
			<ul>
${category.components
	.map((component) => `				<li data-ref="item" data-search="${searchText(category, component)}"><a href="${base}pages/${component.name}.html"${component === current ? ` aria-current="page"` : ""}>${component.name}</a></li>`)
	.join("\n")}
			</ul>
		</div>`,
	)
	.join("\n")}
		<p class="sidebar__empty" data-ref="empty" hidden>Nothing has that name.</p>
	</div>
</nav>`;

/* ---------------------------------------------------------------- The controls of an option */

const inputId = (group, key) => `${group}-${key.replace(/^--/, "")}`;

const label = (value) => (typeof value === "string" ? value : Array.isArray(value) ? value.join(" + ") : String(value));

const controlInput = (group, key, field, value) => {
	const id = inputId(group, key);
	const describedBy = `aria-describedby="${id}-text"`;
	const type = field.type || (field.choices ? "choices" : field.min !== undefined ? "number" : typeof field.default === "boolean" ? "switch" : "text");

	if (type === "switch") {
		return `<input type="checkbox" role="switch" id="${id}" data-ref="input" ${describedBy}${value ? " checked" : ""}>`;
	}
	if (type === "choices" && field.choices.length <= 4) {
		return `<div class="segmented" role="radiogroup" aria-label="${escapeAttribute(key)}" ${describedBy}>${field.choices
			.map((choice) => {
				const isChecked = JSON.stringify(choice) === JSON.stringify(value);
				return `<label><input type="radio" name="${id}" data-ref="input" value="${escapeAttribute(JSON.stringify(choice))}"${isChecked ? " checked" : ""}><span>${escapeText(label(choice))}</span></label>`;
			})
			.join("")}</div>`;
	}
	if (type === "choices") {
		return `<select id="${id}" data-ref="input" ${describedBy}>${field.choices
			.map((choice) => {
				const isSelected = JSON.stringify(choice) === JSON.stringify(value);
				return `<option value="${escapeAttribute(JSON.stringify(choice))}"${isSelected ? " selected" : ""}>${escapeText(label(choice))}</option>`;
			})
			.join("")}</select>`;
	}
	if (type === "number") {
		const range = `min="${field.min}" max="${field.max}" step="${field.step}"`;
		const shown = value === null ? "" : value;
		// The value can also be typed in, beyond the range of the slider
		return `<input type="range" data-ref="input" aria-label="${escapeAttribute(key)}" ${describedBy} ${range} value="${shown === "" ? field.min : shown}" style="--fill: ${getFill(field, value)}">
			<span class="number"${field.unit ? ` style="--unit: ${field.unit.length}ch"` : ""}><input type="number" id="${id}" data-ref="input" step="any" value="${shown}"${field.default === null ? ` placeholder="null"` : ""}>${field.unit ? `<span>${escapeText(field.unit)}</span>` : ""}</span>`;
	}
	if (type === "json") {
		return `<textarea id="${id}" data-ref="input" data-type="json" rows="${field.rows || 2}" spellcheck="false" ${describedBy}>${escapeText(JSON.stringify(value))}</textarea>`;
	}
	return `<input type="text" id="${id}" data-ref="input" value="${value === null ? "" : escapeAttribute(value)}"${field.placeholder ? ` placeholder="${escapeAttribute(field.placeholder)}"` : ""} autocomplete="off" spellcheck="false" ${describedBy}>`;
};

const control = (group, key, field, value) => {
	const id = inputId(group, key);
	const isSwitch = typeof field.default === "boolean" && !field.choices;
	// A group of radio buttons has no single input to point to
	const isGroup = field.choices && field.choices.length <= 4;
	const name = isGroup ? `<span class="control__name">${key}</span>` : `<label class="control__name" for="${id}">${key}</label>`;
	const isChanged = JSON.stringify(value) !== JSON.stringify(field.default);
	return `		<div class="control${isSwitch ? " control--switch" : ""}" data-ref="control" data-group="${group}" data-key="${key}"${isChanged ? " data-changed" : ""}>
			${name}
			<button type="button" class="control__reset" data-ref="reset" aria-label="Reset ${key}" title="Back to the default: ${escapeAttribute(label(field.default))}">${ICONS.undo}</button>
			<div class="control__input">${controlInput(group, key, field, value)}</div>
			<p class="control__text" id="${id}-text">${escapeText(field.description)}</p>
		</div>`;
};

const GROUPS = {
	options: ["Options", "data-options"],
	attributes: ["Attributes", "in the markup"],
	styles: ["Styles", "in the SCSS"],
};

const panel = (component, values) => {
	const groups = Object.entries(GROUPS).filter(([group]) => Object.keys(component[group] || {}).length);
	return `<aside class="panel" aria-label="Properties">
	<div class="panel__inner">
		<div class="panel__head">
			<h2>Properties</h2>
			<button type="button" class="text-button" data-ref="resetAll" disabled>Reset all</button>
		</div>
		<div class="panel__body">
${groups
	.map(
		([group, [title, note]]) => `		<section class="panel__group">
		<h3>${title}<span>${note}</span></h3>
${Object.entries(component[group])
	.map(([key, field]) => control(group, key, field, values[group][key]))
	.join("\n")}
		</section>`,
	)
	.join("\n")}${component.more ? `\n		<p class="panel__more">${escapeText(component.more)}</p>` : ""}
		</div>
	</div>
</aside>`;
};

/* ---------------------------------------------------------------- The page of a component */

/** Every value of a preset, whether it differs from the default or not. */
export const presetValues = (component, preset = component.presets[0]) => {
	const values = {};
	for (const group of Object.keys(GROUPS)) {
		values[group] = {};
		for (const [key, field] of Object.entries(component[group] || {})) {
			values[group][key] = preset[group]?.[key] ?? field.default;
		}
	}
	return values;
};

export const presetHtml = (component, preset = component.presets[0]) => {
	const values = presetValues(component, preset);
	return renderHtml(preset.html || component.html, changedOptions(component.options, values.options), { ...values.options, ...values.attributes });
};

const asset = ({ type, id, url, integrity, module }) => {
	const check = integrity ? ` integrity="${integrity}" crossorigin=""` : "";
	return type === "style"
		? `<link id="${id}" rel="stylesheet" data-href="${url}"${check}>`
		: `<script id="${id}"${module ? ` type="module"` : ""} data-src="${url}"${check}></script>`;
};
export const assetTags = (component) => (component.assets || []).map(asset).join("\n");

export const componentPage = ({ component, sources, size, categories, previous, next }) => {
	const values = presetValues(component);
	const options = changedOptions(component.options, values.options);
	const file = (extension) => `<a href="${REPOSITORY}/blob/master/examples/${component.name}.${extension}">examples/${component.name}.${extension}</a>`;
	const tabs = [
		{ id: "html", title: "HTML", code: cleanHtml(presetHtml(component)), note: "The markup as it is in the preview." },
		{ id: "php", title: "PHP", code: renderPhp(sources.php, options, values.attributes), note: `A template part for WordPress: ${file("php")}` },
		{ id: "scss", title: "SCSS", code: sources.scss, note: `${file("scss")}. Buttons, form fields and type come from the site.` },
		{ id: "js", title: "JS", code: sources.js, note: file("js") },
	];
	if (component.assets) {
		tabs.push({ id: "library", title: "Library", lang: "html", code: assetTags(component), note: "Once per page. Gia loads the files when the first component needs them." });
	}

	const facts = [
		`<li><strong>${size}</strong> minified and gzipped</li>`,
		component.library && `<li>Loads <strong>${escapeText(component.library)}</strong> ${component.libraryOption ? `with <code>${component.libraryOption}</code>` : "on demand"}</li>`,
		component.uses && `<li>Shown with ${component.uses.map((name) => `<a href="${name}.html">${name}</a>`).join(" and ")}</li>`,
	].filter(Boolean);

	const data = {
		name: component.name,
		options: component.options,
		attributes: component.attributes || {},
		styles: component.styles || {},
		presets: component.presets,
		html: component.html,
		before: component.before,
		after: component.after,
		php: sources.php,
		ai: aiContext(component),
	};

	return `<!DOCTYPE html>
<html lang="en">
<!-- Built by scripts/demo.mjs from examples/${component.name}.* and demo/src/components/${component.name}.mjs -->
<head>
${head({ title: `${component.name} – Gia examples`, description: component.description, base: "../" })}
</head>
<body class="with-sidebar">
<a class="skip-link" href="#main">Skip to the example</a>
${header({ base: "../", hasSidebar: true })}
${navigation({ categories, base: "../", current: component })}
<main class="component" id="main">
	<header class="component__head">
		<h1>${component.name}</h1>
		<p class="lead">${escapeText(component.description)}</p>
		<ul class="facts">
			${facts.join("\n\t\t\t")}
		</ul>
	</header>
	<div class="playground" data-component="Playground">
		<div class="toolbar">
			<div class="presets" role="group" aria-label="Variants">
				${component.presets.map((preset, i) => `<button type="button" data-ref="preset" aria-pressed="${i === 0}">${escapeText(preset.name)}</button>`).join("\n\t\t\t\t")}
			</div>
			<div class="toolbar__tools">
				<span class="size" data-ref="size" aria-hidden="true"></span>
				<div class="widths" role="group" aria-label="Width of the preview">
					<button type="button" class="icon-button" data-ref="width" data-width="390" aria-pressed="false" aria-label="Phone, 390 pixels" title="Phone, 390 px">${ICONS.phone}</button>
					<button type="button" class="icon-button" data-ref="width" data-width="768" aria-pressed="false" aria-label="Tablet, 768 pixels" title="Tablet, 768 px">${ICONS.tablet}</button>
					<button type="button" class="icon-button" data-ref="width" data-width="" aria-pressed="true" aria-label="Full width" title="Full width">${ICONS.full}</button>
				</div>
				<button type="button" class="icon-button" data-ref="replay" aria-label="Start again" title="Start again">${ICONS.replay}</button>
				<a class="icon-button" href="../preview/${component.name}.html" target="_blank" rel="noopener" aria-label="Open the preview in a new tab" title="Open in a new tab">${ICONS.open}</a>
			</div>
		</div>
		<section class="stage" aria-label="Preview">
			<div class="stage__view" style="--stage-height: ${component.height}px">
				<div class="stage__frame" data-ref="view"><iframe data-ref="frame" src="../preview/${component.name}.html" title="Preview of ${component.name}" allow="clipboard-write; fullscreen"></iframe></div>
			</div>
			<div class="stage__foot">
				${component.hint ? `<p class="hint">${escapeText(component.hint)}</p>` : ""}
				<dl class="readout"${component.url ? "" : " hidden"}><dt>URL</dt><dd data-ref="address">/</dd></dl>
				<dl class="readout readout--state" data-ref="readout" hidden><dt>State</dt><dd data-ref="state" tabindex="0"></dd></dl>
			</div>
		</section>
		${panel(component, values).replace(/\n/g, "\n\t\t")}
		<section class="code" aria-label="Code">
			<div class="code__bar">
				<div class="code__tabs" role="tablist" aria-label="Language">
					${tabs.map((tab, i) => `<button type="button" role="tab" data-ref="tab" id="tab-${tab.id}" aria-controls="panel-${tab.id}" aria-selected="${i === 0}"${i ? ` tabindex="-1"` : ""}>${tab.title}</button>`).join("\n\t\t\t\t\t")}
				</div>
				<div class="copy">
					<span class="copy__status" role="status" data-ref="copyStatus"></span>
					<button type="button" class="copy__button copy__button--quiet" data-ref="copyForAI" aria-label="Copy for AI" title="All files with the chosen options, and what an AI has to know about them">${ICONS.copy}${ICONS.check}<span><span class="copy__label">Copy for </span>AI</span></button>
					<button type="button" class="copy__button" data-ref="copy">${ICONS.copy}${ICONS.check}<span class="copy__label" data-ref="copyLabel">Copy HTML</span></button>
				</div>
			</div>
${tabs
	.map(
		(tab, i) => `			<div class="code__panel" role="tabpanel" data-ref="panel" id="panel-${tab.id}" aria-labelledby="tab-${tab.id}"${i ? " hidden" : ""}>
				<div class="code__note"><span>${tab.note}</span>${tab.id === "js" ? `<div class="segmented" role="radiogroup" aria-label="How Gia is loaded"><label><input type="radio" name="js-format" data-ref="format" value="script" checked><span>Script tag</span></label><label><input type="radio" name="js-format" data-ref="format" value="module"><span>ES module</span></label></div>` : ""}</div>
				<pre tabindex="0"><code data-ref="code" data-lang="${tab.lang || tab.id}">${escapeText(tab.code)}</code></pre>
			</div>`,
	)
	.join("\n")}
		</section>
		<script type="application/json" data-ref="data">${json(data)}</script>
	</div>
	<nav class="pager" aria-label="Next and previous component">
		${previous ? `<a href="${previous.name}.html" rel="prev"><span>Previous</span>${previous.name}</a>` : "<span></span>"}
		${next ? `<a href="${next.name}.html" rel="next"><span>Next</span>${next.name}</a>` : "<span></span>"}
	</nav>
</main>
${scripts("../")}
</body>
</html>
`;
};

/* ---------------------------------------------------------------- The preview */

export const previewPage = ({ component, css }) => {
	const names = [...(component.uses || []), component.name];
	const usedAssets = [component, ...(component.usedComponents || [])].map(assetTags).filter(Boolean).join("\n");
	return `<!DOCTYPE html>
<html lang="en">
<!-- Built by scripts/demo.mjs from examples/${component.name}.* and demo/src/components/${component.name}.mjs -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${component.name} – Preview</title>
${themeScript}
<link rel="stylesheet" href="../assets/css/preview.css">
<style data-preview-styles>
${css.trim()}
</style>
${component.css ? `<style>\n${component.css.trim()}\n</style>\n` : ""}</head>
<body class="preview preview--${component.layout}">
<div data-preview>
${[component.before, presetHtml(component), component.after].filter(Boolean).join("\n")}
</div>
${usedAssets ? `${usedAssets}\n` : ""}${component.scripts ? `${component.scripts}\n` : ""}<script src="../../dist/gia.full.umd.js"></script>
${names.map((name) => `<script src="../../examples/${name}.js"></script>`).join("\n")}
<script src="../assets/js/shared.js"></script>
<script src="../assets/js/preview.js" data-name="${component.name}"></script>
</body>
</html>
`;
};

/* ---------------------------------------------------------------- The overview */

export const overviewPage = ({ categories, count }) => `<!DOCTYPE html>
<html lang="en">
<!-- Built by scripts/demo.mjs from demo/src -->
<head>
${head({ title: "Gia examples", description: `${count} components for server-rendered pages, each with a preview, its options and code to copy.`, base: "" })}
</head>
<body>
<a class="skip-link" href="#main">Skip to the components</a>
${header({ base: "" })}
<main class="overview" id="main" data-component="DemoOverview">
	<header class="hero">
		<h1>Interactive components, ready to copy</h1>
		<p class="lead">${count} examples built with Gia for WordPress and every other page that comes from the server. Change any option, see it at once, and take the finished HTML, PHP, SCSS and JS with you.</p>
	</header>
	<section class="try" data-component="DemoTry" aria-label="Try it: the Marquee example">
		<div data-component="Marquee" data-ref="marquee" data-options='{"speed":1}' aria-hidden="true">
			<div class="marquee-track" data-ref="track">
				${[1, 2, 3, 6, 5, 8, 4, 7].map((number) => `<div class="marquee-item"><img src="assets/img/art-${number}.svg" alt="" width="1200" height="800"></div>`).join("\n\t\t\t\t")}
			</div>
		</div>
		<div class="try__controls">
			<label class="try__control"><span>speed</span><input type="range" data-ref="speed" min="0" max="8" step="0.25" value="1" style="--fill: 12.5%"></label>
			<div class="try__control"><span>direction</span><div class="segmented" role="radiogroup" aria-label="direction"><label><input type="radio" name="direction" data-ref="direction" value="left" checked><span>left</span></label><label><input type="radio" name="direction" data-ref="direction" value="right"><span>right</span></label></div></div>
			<code class="try__code" data-ref="code">data-component="Marquee"</code>
			<a class="try__link" href="pages/Marquee.html">All options${ICONS.arrow}</a>
		</div>
	</section>
	<div class="filters">
		<div class="chips" role="group" aria-label="Category">
			<button type="button" data-ref="chip" data-category="" aria-pressed="true">All</button>
			${categories.map((category) => `<button type="button" data-ref="chip" data-category="${category.id}" aria-pressed="false">${escapeText(category.name)}</button>`).join("\n\t\t\t")}
		</div>
		${searchField}
	</div>
	${vignetteDefs}
	<h2 class="visually-hidden">Components</h2>
	<ul class="cards">
${categories
	.flatMap((category) =>
		category.components.map(
			(component) => `		<li data-ref="item" data-category="${category.id}" data-search="${searchText(category, component, component.description)}"><a class="card" href="pages/${component.name}.html">
			${vignette(component.name)}
			<strong>${component.name}<small>${escapeText(category.name)}</small></strong>
			<span>${escapeText(component.description)}</span>
		</a></li>`,
		),
	)
	.join("\n")}
	</ul>
	<p class="overview__empty" data-ref="empty" hidden>No component matches.</p>
	<footer class="overview__foot">
		<p>Every example runs with the Full and the Mini build of Gia.</p>
	</footer>
</main>
${scripts("", ["Marquee"])}
</body>
</html>
`;
