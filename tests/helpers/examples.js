const path = require("path");

const root = path.join(__dirname, "../..");

// Frames that the test steps by hand: requestAnimationFrame, performance.now() and the document timeline
// follow the same clock, so the refresh rate of the machine doesn't matter
const fakeClock = () => {
	let now = 1000;
	let id = 0;
	let queue = new Map();
	performance.now = () => now;
	Object.defineProperty(document.timeline, "currentTime", { get: () => now });
	window.requestAnimationFrame = (callback) => (queue.set(++id, callback), id);
	window.cancelAnimationFrame = (handle) => queue.delete(handle);
	window.runFrames = (hz, duration) => {
		for (let i = Math.round((duration * hz) / 1000); i > 0; i--) {
			now += 1000 / hz;
			const callbacks = queue;
			queue = new Map();
			for (const callback of callbacks.values()) callback(now);
		}
	};
};

const openExample = async (page, tier, name, body, { before, css = "" } = {}) => {
	await page.setViewportSize({ width: 1000, height: 600 });
	await page.setContent(`<!DOCTYPE html><html><head><style>body { margin: 0 } ${css}</style></head><body>${body}</body></html>`);
	if (before) await page.evaluate(before);
	await page.addScriptTag({ path: path.join(root, `dist/gia.${tier}.umd.js`) });
	await page.addScriptTag({ path: path.join(root, `examples/${name}.js`) });
	await page.evaluate(() => gia.loadComponents());
};

const frames = (page, count) =>
	page.evaluate(async (n) => {
		for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
	}, count);

// What screen readers get from the browser, as "role: name". Playwright's own locators don't know `inert`.
const accessibilityTree = async (page) => {
	const session = await page.context().newCDPSession(page);
	const { nodes } = await session.send("Accessibility.getFullAXTree");
	await session.detach();
	const byId = new Map(nodes.map((node) => [node.nodeId, node]));
	// In reading order: the browser lists them level by level
	const read = (node) => [node, ...(node.childIds || []).flatMap((id) => (byId.has(id) ? read(byId.get(id)) : []))];
	return read(nodes[0]).filter((node) => !node.ignored).map((node) => `${node.role?.value}: ${node.name?.value ?? ""}`);
};

// Like a browser without CSS anchor positioning: element.style doesn't know the properties, and takes no anchor()
const withoutAnchors = () => {
	const unknown = /^(anchor-?name|position-?(anchor|try|area))/i;
	const { get, ...rest } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "style");
	Object.defineProperty(HTMLElement.prototype, "style", {
		...rest,
		get() {
			return new Proxy(get.call(this), {
				has: (style, key) => !unknown.test(String(key)) && key in style,
				get: (style, key) => (typeof style[key] === "function" ? style[key].bind(style) : style[key]),
				set: (style, key, value) => (unknown.test(key) || /anchor\(/.test(value) || (style[key] = value), true),
			});
		},
	});
};

const withoutPopover = () => {
	for (const key of ["popover", "showPopover", "hidePopover", "togglePopover"]) delete HTMLElement.prototype[key];
};

module.exports = { openExample, fakeClock, frames, accessibilityTree, withoutAnchors, withoutPopover };
