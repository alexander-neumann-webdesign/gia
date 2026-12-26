/**
 * Mounts the component of a preview. When the preview is embedded in the page of the component, it also
 * takes over the options that are chosen there, and reports the state and the URL back.
 */
(() => {
	const { name } = document.currentScript.dataset;
	gia.loadComponents();

	// Opened in a tab of its own
	if (window.parent === window) return;

	const page = document.querySelector("[data-preview]");
	const styleSheet = document.querySelector("[data-preview-styles]");
	const css = styleSheet.textContent;
	const elements = () => [...document.querySelectorAll(`[data-component="${name}"]`)];

	// file: pages have no origin they could name
	const isFile = location.protocol === "file:";
	const send = (message) => window.parent.postMessage({ source: "gia-preview", ...message }, isFile ? "*" : location.origin);

	/* What the component is doing: the values of its state that CSS can use as well */
	let reported = null;
	const reportState = (component) => {
		if (!component.element) return;
		const values = [];
		for (const [key, value] of Object.entries(component.state)) {
			if (!["string", "number", "boolean"].includes(typeof value)) continue;
			const attribute = `data-${key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;
			const isMirrored = component.element.getAttribute(attribute) === String(value);
			values.push(isMirrored ? `${attribute}="${value}"` : `${key}: ${value}`);
		}
		send({ type: "state", values });
	};
	const watchState = () => {
		reported = null;
		for (const element of elements()) {
			const component = gia.getComponentFromElement(element);
			if (!component) continue;
			reported ||= component;
			const { setState } = component;
			component.setState = (changes) => {
				setState.call(component, changes);
				requestAnimationFrame(() => reportState(component));
			};
		}
	};

	// The attributes follow the state in the next frame
	const reportFirstState = () => setTimeout(() => reported && reportState(reported), 50);

	/* Components that write to the URL do so without an event */
	const reportUrl = () => send({ type: "url", url: decodeURI(location.search + location.hash) });
	for (const method of ["pushState", "replaceState"]) {
		const original = history[method];
		history[method] = (...args) => {
			original.apply(history, args);
			reportUrl();
		};
	}
	window.addEventListener("popstate", reportUrl);

	const greet = () => {
		reportFirstState();
		reportUrl();
		send({ type: "ready" });
	};

	const actions = {
		hello: greet,
		/** New markup, and with it new instances: for options that a component reads while it mounts. */
		render({ html }) {
			gia.removeComponents(page);
			if (location.search || location.hash) history.replaceState(null, "", location.pathname);
			page.innerHTML = html;
			gia.loadComponents(page);
			watchState();
			reportFirstState();
		},
		/** For options that a component reads each time it needs them: it goes on as it is. */
		options({ options, attribute }) {
			for (const element of elements()) {
				const component = gia.getComponentFromElement(element);
				if (component) Object.assign(component.options, options);
				element.setAttribute("data-options", attribute);
			}
		},
		styles({ styles }) {
			styleSheet.textContent = giaDemo.renderStyles(css, styles);
			// Components that have measured something measure it again
			window.dispatchEvent(new Event("resize"));
		},
		theme({ theme }) {
			document.documentElement.dataset.theme = theme;
		},
	};

	window.addEventListener("message", ({ source, origin, data }) => {
		if (source !== window.parent || (!isFile && origin !== location.origin)) return;
		if (Object.hasOwn(actions, data?.type)) actions[data.type](data);
	});

	// The links in the previews lead nowhere
	document.addEventListener("click", (event) => {
		if (event.target.closest('a[href^="/"]')) event.preventDefault();
	});
	document.addEventListener("submit", (event) => {
		if (!event.defaultPrevented) event.preventDefault();
	});

	// gia.loadComponents() has waited for this event as well
	document.addEventListener("DOMContentLoaded", () => {
		watchState();
		greet();
	});
})();
