/** The demo itself, built with Gia as well. Works with the mini build, like the examples. */

/* ---------------------------------------------------------------- Colours for the code */

/**
 * Marks the code with the CSS Custom Highlight API: the text stays one piece, so selecting and copying it
 * gives exactly what is shown. Browsers without the API show it in one colour.
 */
const highlightCode = (() => {
	const KEYWORDS = "async|await|break|case|catch|class|const|constructor|continue|default|delete|do|else|export|extends|false|finally|for|from|function|get|if|import|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|void|while|yield";
	const PHP_KEYWORDS = "array|as|break|continue|echo|else|elseif|endforeach|endif|endwhile|false|foreach|fn|function|if|in|null|return|true|use|while";
	const grammars = {
		js: new RegExp(
			[
				String.raw`(?<comment>\/\/.*|\/\*[\s\S]*?\*\/)`,
				String.raw`(?<string>\x60(?:\\[\s\S]|[^\x60\\])*\x60|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|(?<=[=(,:!&|?]\s*)\/(?![*/\s])(?:\\.|\[(?:\\.|[^\]\n])*\]|[^/\\\n])+\/[gimsuy]*)`,
				String.raw`(?<keyword>(?<![.\w$])(?:${KEYWORDS})(?![\w$]))`,
				String.raw`(?<number>\b\d[\d_.]*(?:e[+-]?\d+)?\b)`,
				String.raw`(?<name>[A-Za-z_$][\w$]*(?=\())`,
			].join("|"),
			"g",
		),
		scss: new RegExp(
			[
				String.raw`(?<comment>\/\/.*|\/\*[\s\S]*?\*\/)`,
				String.raw`(?<string>"[^"\n]*"|'[^'\n]*')`,
				String.raw`(?<keyword>@[\w-]+|!important)`,
				String.raw`(?<name>\$[\w-]+|--[\w-]+)`,
				String.raw`(?<attribute>(?<=^\s*)[\w-]+(?=:\s))`,
				String.raw`(?<number>#[0-9a-fA-F]{3,8}\b|(?<![\w-])-?\d*\.?\d+(?:%|[a-z]+)?)`,
			].join("|"),
			"gm",
		),
		html: new RegExp(
			[
				String.raw`(?<comment><!--[\s\S]*?-->)`,
				String.raw`(?<keyword><\/?[a-zA-Z][\w-]*|\/?>)`,
				String.raw`(?<attribute>[\w:-]+(?==["']))`,
				String.raw`(?<string>(?<==)"[^"]*"|(?<==)'[^']*')`,
			].join("|"),
			"g",
		),
		php: new RegExp(
			[
				String.raw`(?<comment>\/\/.*|\/\*[\s\S]*?\*\/)`,
				String.raw`(?<keyword><\?(?:php|=)|\?>|(?<![\w$>])(?:${PHP_KEYWORDS})(?!\w))`,
				String.raw`(?<string>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
				String.raw`(?<attribute>\$\w+)`,
				String.raw`(?<number>\b\d[\d_.]*\b)`,
				String.raw`(?<name>\b\w+(?=\())`,
			].join("|"),
			"g",
		),
	};
	const PHP = /<\?(?:php|=)[\s\S]*?(?:\?>|$)/g;

	// What the options have written into the code
	const changed = {
		html: /data-options='[^']*'/g,
		php: /^\$options = \[[\s\S]*?\];/gm,
	};

	const tokenize = (grammar, text, offset, suffix, tokens) => {
		for (const match of text.matchAll(grammar)) {
			const type = Object.keys(match.groups).find((key) => match.groups[key] !== undefined);
			tokens.push([type + suffix, offset + match.index, match[0].length]);
		}
	};

	return (element, extra = changed[element.dataset.lang]) => {
		if (!CSS.highlights) return;
		const text = element.textContent;
		const { lang } = element.dataset;
		const tokens = [];
		if (lang === "php") {
			// The HTML around the PHP. Inside of an attribute, PHP counts as part of its value.
			tokenize(grammars.html, text.replace(PHP, (code) => code.replace(/["'<>=]/g, " ")), 0, "", tokens);
			for (const match of text.matchAll(PHP)) {
				tokens.push(["plain", match.index, match[0].length]);
				tokenize(grammars.php, match[0], match.index, "-php", tokens);
			}
		} else {
			tokenize(grammars[lang], text, 0, "", tokens);
		}
		if (extra) for (const match of text.matchAll(extra)) tokens.push(["changed", match.index, match[0].length]);

		CSS.highlights.clear();
		const node = element.firstChild;
		for (const [type, start, length] of tokens) {
			if (!CSS.highlights.has(type)) {
				const highlight = new Highlight();
				highlight.priority = type === "plain" ? 1 : type.endsWith("-php") ? 2 : 0;
				CSS.highlights.set(type, highlight);
			}
			CSS.highlights.get(type).add(new StaticRange({ startContainer: node, startOffset: start, endContainer: node, endOffset: start + length }));
		}
	};
})();

/* ---------------------------------------------------------------- Navigation */

class DemoNavigation extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = { search: null, list: null, group: [], item: [], empty: null };
	}

	mount() {
		this.listen(this.ref.search, "input", this.filter);
		this.listen(this.ref.search, "keydown", this.handleSearchKey);
		this.listen(document, "keydown", this.handleKey);
		this.listen("toggle", this.showCurrent);
		this.showCurrent();
	}

	/** Only scrolls the list. scrollIntoView() would move the page as well. */
	showCurrent() {
		const { list } = this.ref;
		const current = this.find('[aria-current="page"]');
		if (!current) return;
		const { top, height } = current.getBoundingClientRect();
		list.scrollTop += top - list.getBoundingClientRect().top - (list.clientHeight - height) / 2;
	}

	filter() {
		const query = this.ref.search.value.trim();
		for (const item of this.ref.item) item.hidden = !giaDemo.matches(item.dataset.search, query);
		for (const group of this.ref.group) group.hidden = !group.querySelector("li:not([hidden])");
		this.ref.empty.hidden = this.ref.group.some((group) => !group.hidden);
	}

	handleSearchKey(event) {
		if (event.key === "Enter") this.find("li:not([hidden]) a")?.click();
		if (event.key === "Escape" && this.ref.search.value) {
			event.preventDefault();
			this.ref.search.value = "";
			this.filter();
		}
	}

	handleKey(event) {
		if (event.key !== "/" || event.ctrlKey || event.metaKey || event.target.closest("input, textarea, select")) return;
		event.preventDefault();
		if (!this.ref.search.checkVisibility()) this.element.showPopover();
		this.ref.search.focus();
	}
}

class DemoOverview extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = { search: null, chip: [], item: [], empty: null };
		this.setState({ query: "", category: "" });
	}

	mount() {
		this.listen(this.ref.search, "input", () => this.setState({ query: this.ref.search.value.trim() }));
		this.listen(this.ref.search, "keydown", this.handleSearchKey);
		this.listen(document, "keydown", this.handleKey);
		for (const chip of this.ref.chip) this.listen(chip, "click", () => this.setState({ category: chip.dataset.category }));
	}

	stateChange() {
		const { query, category } = this.state;
		for (const chip of this.ref.chip) chip.setAttribute("aria-pressed", chip.dataset.category === category);
		for (const item of this.ref.item) {
			item.hidden = !giaDemo.matches(item.dataset.search, query) || (category !== "" && item.dataset.category !== category);
		}
		this.ref.empty.hidden = this.ref.item.some((item) => !item.hidden);
	}

	handleSearchKey(event) {
		if (event.key === "Enter") this.find(".cards li:not([hidden]) a")?.click();
	}

	handleKey(event) {
		if (event.key !== "/" || event.ctrlKey || event.metaKey || event.target.closest("input")) return;
		event.preventDefault();
		this.ref.search.focus();
	}
}

/** The Marquee on the overview. Its speed changes while it moves, without starting it again. */
class DemoTry extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = { marquee: null, speed: null, direction: [], code: null };
	}

	mount() {
		this.listen("input", this.update);
	}

	update() {
		const { marquee, speed, direction, code } = this.ref;
		const options = { speed: speed.valueAsNumber, direction: direction.find((input) => input.checked).value };
		speed.style.setProperty("--fill", giaDemo.getFill(speed, options.speed));

		const component = gia.getComponentFromElement(marquee);
		Object.assign(component.options, options);
		if (!component.prefersReducedMotion) {
			component.baseSpeed = options.speed * (options.direction === "left" ? -1 : 1);
			component.wake();
		}

		const changed = giaDemo.changedOptions({ speed: { default: 1 }, direction: { default: "left" } }, options);
		code.textContent = giaDemo.renderHtml('data-component="Marquee" {{options}}', changed).trim();
	}
}

/* ---------------------------------------------------------------- Preview, options and code */

class Playground extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = {
			data: null, frame: null, view: null, size: null, address: null, state: null, readout: null,
			preset: [], width: [], replay: null,
			control: [], resetAll: null,
			tab: [], panel: [], code: [], format: [], copy: null, copyLabel: null, copyForAI: null, copyStatus: null,
		};
		// Whether the preview has loaded and listens
		this.setState({ isReady: false });
	}

	mount() {
		this.data = JSON.parse(this.ref.data.textContent);
		this.source = Object.fromEntries(this.ref.code.map((code) => [code.closest('[role="tabpanel"]').id.slice(6), code.textContent]));
		this.controls = new Map(this.ref.control.map((control) => [`${control.dataset.group}.${control.dataset.key}`, control]));
		this.usePreset(0);
		this.restore();

		for (const [i, button] of this.ref.preset.entries()) this.listen(button, "click", () => this.selectPreset(i));
		for (const button of this.ref.width) this.listen(button, "click", this.handleWidth);
		this.listen(this.ref.replay, "click", this.render);
		this.listen(window, "message", this.handleMessage);

		for (const control of this.ref.control) {
			this.listen(control, "input", this.handleInput);
			this.listen(control, "change", this.handleInput);
			this.listen(control.querySelector('[data-ref="reset"]'), "click", this.handleReset);
		}
		this.listen(this.ref.resetAll, "click", () => this.selectPreset(this.preset));

		for (const tab of this.ref.tab) {
			this.listen(tab, "click", () => this.selectTab(tab));
			this.listen(tab, "keydown", this.handleTabKey);
		}
		for (const input of this.ref.format) this.listen(input, "change", this.handleFormat);
		this.listen(this.ref.copy, "click", () => this.copy(this.ref.copy, this.getCode(this.tab).textContent));
		this.listen(this.ref.copyForAI, "click", () => this.copy(this.ref.copyForAI, this.getContext()));

		this.observeResize(this.ref.view, this.showSize);
		this.selectTab(this.ref.tab[0]);
		// If the preview was faster, its first message had no listener yet
		this.send({ type: "hello" });

		// The colours follow the switch of the page
		const themeObserver = new MutationObserver(this.sendTheme);
		themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme"] });
		return () => {
			themeObserver.disconnect();
			clearTimeout(this.renderTimeout);
			clearTimeout(this.copyTimeout);
		};
	}

	/* ------------------------------------------------ Values */

	usePreset(index) {
		this.preset = index;
		const preset = this.data.presets[index];
		this.values = {};
		for (const group of ["options", "attributes", "styles"]) {
			this.values[group] = {};
			for (const key in this.data[group]) this.values[group][key] = preset[group]?.[key] ?? this.data[group][key].default;
		}
		this.template = preset.html || this.data.html;
	}

	selectPreset(index) {
		this.usePreset(index);
		this.showControls();
		this.save();
		this.updateCode();
		this.sendStyles();
		this.render();
	}

	/** The options are part of the URL, so a setup can be shared and survives a reload. */
	save() {
		const start = this.getPresetValues();
		const changes = {};
		for (const group in this.values) {
			for (const key in this.values[group]) {
				if (!giaDemo.isEqual(this.values[group][key], start[group][key])) (changes[group] ||= {})[key] = this.values[group][key];
			}
		}
		const url = new URL(location.href);
		const isDefault = !this.preset && !Object.keys(changes).length;
		if (isDefault) url.searchParams.delete("setup");
		else url.searchParams.set("setup", JSON.stringify({ preset: this.preset, ...changes }));
		try {
			history.replaceState(null, "", url);
		} catch (err) {} // Not allowed for files
		this.ref.resetAll.disabled = !Object.keys(changes).length;
	}

	restore() {
		let setup;
		try {
			setup = JSON.parse(new URLSearchParams(location.search).get("setup"));
		} catch (err) {}
		if (!setup || !this.data.presets[setup.preset]) return;
		this.usePreset(setup.preset);
		for (const group in this.values) {
			for (const key in this.values[group]) {
				const value = setup[group]?.[key];
				const { default: fallback } = this.data[group][key];
				// Only values of the kind the option can have
				if (value !== undefined && (fallback === null || typeof value === typeof fallback)) this.values[group][key] = value;
			}
		}
		this.showControls();
		this.save();
		this.isRestored = true;
	}

	getPresetValues() {
		const preset = this.data.presets[this.preset];
		const values = {};
		for (const group in this.values) {
			values[group] = {};
			for (const key in this.data[group]) values[group][key] = preset[group]?.[key] ?? this.data[group][key].default;
		}
		return values;
	}

	setValue(group, key, value) {
		if (giaDemo.isEqual(this.values[group][key], value)) return;
		this.values[group][key] = value;
		this.markChanged(group, key);
		this.save();
		this.updateCode();

		const field = this.data[group][key];
		if (group === "styles") this.sendStyles();
		else if (field.live) this.send({ type: "options", options: { [key]: value }, attribute: JSON.stringify(this.getChangedOptions()) });
		else {
			// While a slider moves, not every step on the way
			clearTimeout(this.renderTimeout);
			this.renderTimeout = setTimeout(this.render, 80);
		}
	}

	getChangedOptions() {
		return giaDemo.changedOptions(this.data.options, this.values.options);
	}

	/** Every custom property with its unit, but only those that differ from the SCSS. */
	getStyles() {
		const styles = {};
		for (const [key, value] of Object.entries(giaDemo.changedOptions(this.data.styles, this.values.styles))) {
			styles[key] = `${value}${this.data.styles[key].unit || ""}`;
		}
		return styles;
	}

	/* ------------------------------------------------ Controls */

	showControls() {
		for (const [i, button] of this.ref.preset.entries()) button.setAttribute("aria-pressed", i === this.preset);
		for (const control of this.ref.control) {
			const { group, key } = control.dataset;
			this.showValue(control, this.values[group][key]);
			this.markChanged(group, key);
		}
	}

	/** Writes a value into the inputs of a control, except into the one it comes from. */
	showValue(control, value, except) {
		const { group, key } = control.dataset;
		for (const input of control.querySelectorAll('[data-ref="input"]')) {
			if (input.type === "range") input.style.setProperty("--fill", giaDemo.getFill(this.data[group][key], value));
			if (input === except) continue;
			if (input.type === "checkbox") input.checked = value;
			else if (input.type === "radio") input.checked = input.value === JSON.stringify(value);
			else if (input.matches("select, [data-type=json]")) input.value = JSON.stringify(value);
			else input.value = value ?? "";
			input.removeAttribute("aria-invalid");
		}
	}

	/** Marks what is written in the code because it isn't the default. */
	markChanged(group, key) {
		const isChanged = !giaDemo.isEqual(this.values[group][key], this.data[group][key].default);
		this.controls.get(`${group}.${key}`).toggleAttribute("data-changed", isChanged);
	}

	handleInput({ target, currentTarget: control }) {
		const { group, key } = control.dataset;
		const field = this.data[group][key];
		let value;
		if (target.type === "checkbox") value = target.checked;
		else if (target.type === "range") value = target.valueAsNumber;
		else if (target.type === "number") value = target.value === "" ? null : target.valueAsNumber;
		else if (target.matches("[type=radio], select, [data-type=json]")) {
			try {
				value = JSON.parse(target.value);
				target.removeAttribute("aria-invalid");
			} catch (err) {
				target.setAttribute("aria-invalid", "true");
				return;
			}
		} else value = target.value;

		// An empty field stands for the default, if that is null
		if (value === null || value === "") value = field.default === null || field.default === "" ? field.default : value;
		if (value === null && field.default !== null) return;
		this.showValue(control, value, target);
		this.setValue(group, key, value);
	}

	handleReset({ currentTarget }) {
		const control = currentTarget.closest('[data-ref="control"]');
		const { group, key } = control.dataset;
		const value = this.data[group][key].default;
		this.showValue(control, value);
		this.setValue(group, key, value);
		// The button is gone now
		control.querySelector('[data-ref="input"]').focus();
	}

	/* ------------------------------------------------ Preview */

	send(message) {
		this.ref.frame.contentWindow?.postMessage(message, location.protocol === "file:" ? "*" : location.origin);
	}

	render() {
		clearTimeout(this.renderTimeout);
		this.send({ type: "render", html: this.getPreviewHtml() });
	}

	getHtml() {
		return giaDemo.renderHtml(this.template, this.getChangedOptions(), { ...this.values.options, ...this.values.attributes });
	}

	getPreviewHtml() {
		return [this.data.before, this.getHtml(), this.data.after].filter(Boolean).join("\n");
	}

	sendStyles() {
		this.send({ type: "styles", styles: this.getStyles() });
	}

	sendTheme() {
		this.send({ type: "theme", theme: document.documentElement.dataset.theme });
	}

	handleMessage({ source, data }) {
		if (source !== this.ref.frame.contentWindow || data?.source !== "gia-preview") return;
		if (data.type === "ready") {
			this.setState({ isReady: true });
			this.sendTheme();
			if (!this.isRestored) return;
			this.sendStyles();
			this.render();
		} else if (data.type === "url") {
			this.ref.address.textContent = `/${data.url}`;
		} else if (data.type === "state") {
			this.showState(data.values);
		}
	}

	showState(values) {
		this.ref.readout.hidden = !values.length;
		const known = [...this.ref.state.children];
		values.forEach((value, i) => {
			const item = known[i] || this.ref.state.appendChild(document.createElement("code"));
			if (item.textContent === value) return;
			item.textContent = value;
			if (known[i]) item.animate({ color: ["var(--accent)", "var(--ink)"] }, 1200);
		});
		for (const item of known.slice(values.length)) item.remove();
	}

	handleWidth({ currentTarget }) {
		for (const button of this.ref.width) button.setAttribute("aria-pressed", button === currentTarget);
		const { width } = currentTarget.dataset;
		this.ref.view.style.width = width ? `${width}px` : "";
	}

	showSize() {
		const { clientWidth, clientHeight } = this.ref.frame;
		this.ref.size.textContent = `${clientWidth} × ${clientHeight}`;
	}

	/* ------------------------------------------------ Code */

	updateCode() {
		const options = this.getChangedOptions();
		this.setCode("html", giaDemo.cleanHtml(this.getHtml()));
		this.setCode("php", giaDemo.renderPhp(this.data.php, options, this.values.attributes));
		this.setCode("scss", giaDemo.renderStyles(this.source.scss, this.getStyles()));
		this.mutate(this.colourCode);
	}

	getCode(id) {
		return this.ref.panel.find((panel) => panel.id === `panel-${id}`).querySelector("code");
	}

	setCode(id, text) {
		const code = this.getCode(id);
		if (code.textContent !== text) code.textContent = text;
	}

	colourCode() {
		const code = this.getCode(this.tab);
		const styles = Object.keys(this.getStyles());
		const extra = this.tab === "scss" && styles.length ? new RegExp(`(?:${styles.join("|")}): [^;]+;`, "g") : undefined;
		highlightCode(code, extra);
	}

	selectTab(selected) {
		for (const tab of this.ref.tab) {
			const isSelected = tab === selected;
			tab.setAttribute("aria-selected", isSelected);
			tab.tabIndex = isSelected ? 0 : -1;
			document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
		}
		this.tab = selected.id.slice(4);
		this.showCopied(null);
		this.ref.copyLabel.textContent = `Copy ${selected.textContent}`;
		this.colourCode();
	}

	handleTabKey(event) {
		const { tab } = this.ref;
		const index = tab.indexOf(event.currentTarget);
		const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
		if (target === undefined) return;
		event.preventDefault();
		const next = tab.at(target % tab.length);
		this.selectTab(next);
		next.focus();
	}

	handleFormat({ target }) {
		this.setCode("js", target.value === "module" ? giaDemo.toModule(this.source.js, this.data.name) : this.source.js);
		this.colourCode();
	}

	/** Every file as it is shown, between what an AI has to know about the component. */
	getContext() {
		const [start, end] = this.data.ai;
		const files = this.ref.tab.map((tab) => {
			const code = this.getCode(tab.id.slice(4));
			return `## ${tab.textContent}\n\n\`\`\`${code.dataset.lang}\n${code.textContent}\n\`\`\``;
		});
		return [start, ...files, end].filter(Boolean).join("\n\n");
	}

	async copy(button, text) {
		this.showCopied(null);
		try {
			await navigator.clipboard.writeText(`${text}\n`);
			this.showCopied(true, button);
		} catch (err) {
			this.showCopied(false, button);
		}
	}

	/** @param {boolean|null} isCopied null puts the buttons back */
	showCopied(isCopied, clicked) {
		clearTimeout(this.copyTimeout);
		const { copy, copyForAI, copyStatus } = this.ref;
		for (const button of [copy, copyForAI]) {
			button.toggleAttribute("data-copied", isCopied === true && button === clicked);
			button.toggleAttribute("data-failed", isCopied === false && button === clicked);
		}
		if (isCopied === null) {
			copyStatus.textContent = "";
			return;
		}
		const message = isCopied ? "Copied" : "Copying isn't allowed here. Select the code instead.";
		// VoiceOver doesn't read the same message twice in a row
		copyStatus.textContent = this.lastMessage === message ? `${message}\u00a0` : message;
		this.lastMessage = copyStatus.textContent;
		this.copyTimeout = setTimeout(this.showCopied, isCopied ? 2000 : 5000, null);
	}
}

gia.register(DemoNavigation);
gia.register(DemoOverview);
gia.register(DemoTry);
gia.register(Playground);
gia.loadComponents();
