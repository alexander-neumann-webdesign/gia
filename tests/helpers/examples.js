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

module.exports = { openExample, fakeClock, frames };
