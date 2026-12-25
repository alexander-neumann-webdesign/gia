/** The HTML of the overview, of a component's page, and of the preview that is embedded in it. */

import "../assets/js/shared.js";

const { escapeAttribute, changedOptions, renderHtml, cleanHtml, renderPhp } = globalThis.giaDemo;

const REPOSITORY = "https://github.com/alexander-neumann-webdesign/gia";
const THEME_KEY = "gia-demo-theme";

const escapeText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const words = (name) => name.replace(/([a-z])([A-Z])/g, "$1 $2");
const json = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

const icon = (paths) =>
	`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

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
<link rel="preload" href="${base}assets/fonts/archivo-variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/css/demo.css">`;

const themeToggle = `<button type="button" class="icon-button theme-toggle" data-component="ThemeToggle" data-storage-key="${THEME_KEY}" aria-label="Switch between light and dark">${ICONS.sun}${ICONS.moon}</button>`;

const scripts = (base) => `<script src="${base}../dist/gia.full.umd.js"></script>
<script src="${base}../examples/ThemeToggle.js"></script>
<script src="${base}assets/js/shared.js"></script>
<script src="${base}assets/js/demo.js"></script>`;

const pictogram = (component) => `<svg class="pictogram" viewBox="0 0 96 64" aria-hidden="true">${component.icon}</svg>`;

const navigation = ({ categories, base, current }) => `<header class="topbar">
	<a class="brand" href="${base}index.html">Gia <span>examples</span></a>
	<button type="button" class="icon-button" popovertarget="navigation" aria-label="All components">${ICONS.menu}</button>
</header>
<nav class="sidebar" id="navigation" popover data-component="DemoNavigation" aria-label="Components">
	<div class="sidebar__head">
		<a class="brand" href="${base}index.html">Gia <span>examples</span></a>
		${themeToggle}
	</div>
	<label class="search">
		<span class="visually-hidden">Find a component</span>
		<input type="search" data-ref="search" placeholder="Find a component" autocomplete="off" spellcheck="false">
		<kbd aria-hidden="true">/</kbd>
	</label>
	<div class="sidebar__list" data-ref="list">
${categories
	.map(
		(category) => `		<div class="sidebar__group" data-ref="group">
			<h2>${escapeText(category.name)}</h2>
			<ul>
${category.components
	.map((component) => `				<li data-ref="item" data-search="${escapeAttribute(`${component.name} ${words(component.name)} ${category.name}`.toLowerCase())}"><a href="${base}pages/${component.name}.html"${component === current ? ` aria-current="page"` : ""}>${component.name}</a></li>`)
	.join("\n")}
			</ul>
		</div>`,
	)
	.join("\n")}
		<p class="sidebar__empty" data-ref="empty" hidden>Nothing has that name.</p>
	</div>
	<a class="sidebar__link" href="${REPOSITORY}#readme">Documentation on GitHub</a>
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
		return `<input type="range" data-ref="input" aria-label="${escapeAttribute(key)}" ${describedBy} ${range} value="${shown === "" ? field.min : shown}">
			<span class="number"><input type="number" id="${id}" data-ref="input" step="any" value="${shown}"${field.default === null ? ` placeholder="null"` : ""}>${field.unit ? `<span>${escapeText(field.unit)}</span>` : ""}</span>`;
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
	options: ["Options", "Passed to the component in data-options."],
	attributes: ["Attributes", "Part of the markup."],
	styles: ["Custom properties", "Set in the SCSS."],
};

const panel = (component, values) => {
	const groups = Object.entries(GROUPS).filter(([group]) => Object.keys(component[group] || {}).length);
	return `<aside class="panel" aria-label="Options">
	<div class="panel__head">
		<h2>Adjust</h2>
		<button type="button" class="text-button" data-ref="resetAll" disabled>Reset all</button>
	</div>
	<div class="panel__body">
${groups
	.map(
		([group, [title, text]]) => `		<h3>${title}</h3>
		<p class="panel__text">${text}</p>
${Object.entries(component[group])
	.map(([key, field]) => control(group, key, field, values[group][key]))
	.join("\n")}`,
	)
	.join("\n")}${component.more ? `\n		<p class="panel__text panel__more">${escapeText(component.more)}</p>` : ""}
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

const presetHtml = (component, preset = component.presets[0]) => {
	const values = presetValues(component, preset);
	return renderHtml(preset.html || component.html, changedOptions(component.options, values.options), { ...values.options, ...values.attributes });
};

const asset = ({ type, id, url, integrity, module }) => {
	const check = integrity ? ` integrity="${integrity}" crossorigin=""` : "";
	return type === "style"
		? `<link id="${id}" rel="stylesheet" data-href="${url}"${check}>`
		: `<script id="${id}"${module ? ` type="module"` : ""} data-src="${url}"${check}></script>`;
};
const assetTags = (component) => (component.assets || []).map(asset).join("\n");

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
		component.library && `<li>Loads <strong>${escapeText(component.library)}</strong> on demand</li>`,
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
	};

	return `<!DOCTYPE html>
<html lang="en">
<!-- Built by scripts/demo.mjs from examples/${component.name}.* and demo/src/components/${component.name}.mjs -->
<head>
${head({ title: `${component.name} – Gia examples`, description: component.description, base: "../" })}
</head>
<body>
<a class="skip-link" href="#main">Skip to the example</a>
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
		<section class="stage" aria-label="Preview">
			<div class="stage__bar">
				<div class="presets" role="group" aria-label="Variants">
					${component.presets.map((preset, i) => `<button type="button" data-ref="preset" aria-pressed="${i === 0}">${escapeText(preset.name)}</button>`).join("\n\t\t\t\t\t")}
				</div>
				<div class="stage__tools">
					<div class="widths" role="group" aria-label="Width of the preview">
						<button type="button" class="icon-button" data-ref="width" data-width="390" aria-pressed="false" aria-label="Phone, 390 pixels" title="Phone, 390 px">${ICONS.phone}</button>
						<button type="button" class="icon-button" data-ref="width" data-width="768" aria-pressed="false" aria-label="Tablet, 768 pixels" title="Tablet, 768 px">${ICONS.tablet}</button>
						<button type="button" class="icon-button" data-ref="width" data-width="" aria-pressed="true" aria-label="Full width" title="Full width">${ICONS.full}</button>
					</div>
					<button type="button" class="icon-button" data-ref="replay" aria-label="Start again" title="Start again">${ICONS.replay}</button>
					<a class="icon-button" href="../preview/${component.name}.html" target="_blank" rel="noopener" aria-label="Open the preview in a new tab" title="Open in a new tab">${ICONS.open}</a>
				</div>
			</div>
			<div class="stage__view" data-ref="view" style="--stage-height: ${component.height}px">
				<div class="ruler" aria-hidden="true"><span data-ref="size"></span></div>
				<iframe data-ref="frame" src="../preview/${component.name}.html" title="Preview of ${component.name}" allow="clipboard-write; fullscreen"></iframe>
			</div>
			<div class="stage__foot">
				${component.hint ? `<p class="hint">${escapeText(component.hint)}</p>` : ""}
				<dl class="readout"${component.url ? "" : " hidden"}><dt>URL</dt><dd data-ref="address">/</dd></dl>
				<dl class="readout" data-ref="readout" hidden><dt>State</dt><dd data-ref="state"></dd></dl>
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
					<button type="button" class="copy__button" data-ref="copy">${ICONS.copy}${ICONS.check}<span data-ref="copyLabel">Copy HTML</span></button>
				</div>
			</div>
${tabs
	.map(
		(tab, i) => `			<div class="code__panel" role="tabpanel" data-ref="panel" id="panel-${tab.id}" aria-labelledby="tab-${tab.id}"${i ? " hidden" : ""}>
				<div class="code__note"><span>${tab.note}</span>${tab.id === "js" ? `<div class="segmented segmented--code" role="radiogroup" aria-label="How Gia is loaded"><label><input type="radio" name="js-format" data-ref="format" value="script" checked><span>Script tag</span></label><label><input type="radio" name="js-format" data-ref="format" value="module"><span>ES module</span></label></div>` : ""}</div>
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

export const overviewPage = ({ categories, chart, count }) => `<!DOCTYPE html>
<html lang="en">
<!-- Built by scripts/demo.mjs from demo/src -->
<head>
${head({ title: "Gia examples", description: `${count} components for server-rendered pages, each with a preview, its options and code to copy.`, base: "" })}
</head>
<body>
<a class="skip-link" href="#main">Skip to the components</a>
${navigation({ categories, base: "" })}
<main class="overview" id="main">
	<header class="hero">
		<h1>Islands of interactivity</h1>
		<p class="lead">${count} components for pages that come from the server. Try every option in the preview, then copy the HTML, PHP, SCSS and JS.</p>
		${chart}
	</header>
${categories
	.map(
		(category) => `	<section class="category" id="${category.id}">
		<h2>${escapeText(category.name)}</h2>
		<ul class="cards">
${category.components
	.map(
		(component) => `			<li><a class="card" href="pages/${component.name}.html">
				${pictogram(component)}
				<strong>${component.name}</strong>
				<span>${escapeText(component.description)}</span>
			</a></li>`,
	)
	.join("\n")}
		</ul>
	</section>`,
	)
	.join("\n")}
	<footer class="overview__foot">
		<p>Every example runs with the Full and the Mini build of Gia. <a href="${REPOSITORY}#readme">Read the documentation</a></p>
	</footer>
</main>
${scripts("")}
</body>
</html>
`;
