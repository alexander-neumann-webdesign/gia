const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

// The examples must work with the mini build too, so every test here runs the demo page against both.
const root = path.join(__dirname, "..");

// The CDN libraries are not available offline: a callable Proxy stands in for the whole Matter.js API,
// and Runner.start()/stop() record whether the simulation runs.
const matterStub = `
	const any = () => new Proxy(function () {}, { get: (t, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => 0 : (t[k] ??= any())), apply: any });
	window.Matter = any();
	window.Matter.Render = { create: ({ canvas, options }) => ({ canvas, options, bounds: { max: {} } }), run() {}, stop() {} };
	window.Matter.Runner = { create: () => ({}), start: () => (window.physicsRuns = true), stop: () => (window.physicsRuns = false) };
`;

// Like the real file, this only parses as an ES module and exposes a global
const multipleSelectStub = `
	const multipleSelect = (el, options) => {
		window.enhanced = [el.id, options.placeholder];
		el.style.display = "none";
		return { destroy: () => delete window.enhanced };
	};
	window.multipleSelect = multipleSelect;
	export { multipleSelect };
`;
const cdnStubs = { "matter-js": matterStub, "browser/multiple-select.js": multipleSelectStub };

// Records every live listener, including those bound to an AbortSignal
const listenerLedger = () => {
	const live = (window.liveListeners = new Set());
	const entries = [];
	const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
	const useCapture = (options) => !!(typeof options === "object" ? options?.capture : options);
	const find = (target, type, handler, capture) =>
		entries.find((e) => live.has(e) && e.target === target && e.type === type && e.handler === handler && e.capture === capture);
	EventTarget.prototype.addEventListener = function (type, handler, options) {
		const target = this ?? window;
		const capture = useCapture(options);
		const signal = typeof options === "object" ? options?.signal : null;
		if (!(target instanceof AbortSignal) && !signal?.aborted && !find(target, type, handler, capture)) {
			const entry = { target, type, handler, capture };
			entries.push(entry);
			live.add(entry);
			if (signal) add.call(signal, "abort", () => live.delete(entry));
		}
		return add.call(target, type, handler, options);
	};
	EventTarget.prototype.removeEventListener = function (type, handler, options) {
		const target = this ?? window;
		live.delete(find(target, type, handler, useCapture(options)));
		return remove.call(target, type, handler, options);
	};
};

// Examples that need no CDN library, except TooltipNative: its shared popover deliberately outlives the instances
const standalone = [
	"Accordion", "BottomSheet", "ClipboardCopy", "CountUp", "CustomCursor", "Header", "ImageComparison", "ImageHolder",
	"Magnetic", "Marquee", "Modal", "MultiStepForm", "OffCanvasMenu", "PongGame", "Reveal", "ScrollEffect", "SplitText",
	"Tabs", "ThemeToggle", "Toaster", "TodoApp", "UploadField", "VideoHolder", "VideoPlayer",
];

const openDemo = async (page, tier, name) => {
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.route(/^https?:/, (route) => {
		const url = route.request().url();
		const stub = Object.keys(cdnStubs).find((part) => url.includes(part));
		if (stub) {
			const headers = { "access-control-allow-origin": "*" };
			return route.fulfill({ contentType: "text/javascript", headers, body: cdnStubs[stub] });
		}
		return url.endsWith(".css") ? route.fulfill({ contentType: "text/css", body: "" }) : route.abort();
	});
	await page.route("**/gia.full.umd.js", (route) =>
		route.fulfill({ contentType: "text/javascript", path: path.join(root, `dist/gia.${tier}.umd.js`) }),
	);
	await page.goto("file://" + path.join(root, `demo/pages/${name}.html`));
	// Some examples wait until they are near the viewport
	await page.locator(`[data-component="${name}"]`).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
	await page.waitForFunction((n) => {
		const el = document.querySelector(`[data-component="${n}"]`);
		return window.gia?.getComponentFromElement(el)?.isMounted;
	}, name);
	return errors;
};

for (const tier of ["full", "mini"]) {
	test.describe(`examples with the ${tier} build`, () => {
		test("TodoApp adds, completes and deletes a task", async ({ page }) => {
			const errors = await openDemo(page, tier, "TodoApp");
			await page.evaluate(() => (window.sameDocument = true));

			await page.fill(".todo-input", "Buy milk");
			await page.click(".todo-submit-btn");
			await expect(page.locator(".todo-text")).toHaveText(["Buy milk"]);
			await expect(page.locator(".todo-input")).toHaveValue("");
			expect(await page.evaluate(() => window.sameDocument)).toBe(true);

			await page.check(".todo-checkbox");
			expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gia-todo-app-data"))[0].completed)).toBe(true);

			await page.click(".todo-delete-btn");
			await expect(page.locator(".todo-text")).toHaveCount(0);
			expect(errors).toEqual([]);
		});

		test("MatterPhysicsBackground pauses and resumes with its button", async ({ page }) => {
			const errors = await openDemo(page, tier, "MatterPhysicsBackground");
			const button = page.locator(".physics-content button");
			await expect.poll(() => page.evaluate(() => window.physicsRuns)).toBe(true);

			await button.click();
			await expect.poll(() => page.evaluate(() => window.physicsRuns)).toBe(false);
			await expect(button).toHaveAttribute("aria-expanded", "true");

			await button.click();
			await expect.poll(() => page.evaluate(() => window.physicsRuns)).toBe(true);
			expect(errors).toEqual([]);
		});

		test("OffCanvasMenu closes with its close button", async ({ page }) => {
			const errors = await openDemo(page, tier, "OffCanvasMenu");
			const menu = page.locator("#main-menu");
			await page.click('[data-offcanvas-target="main-menu"]');
			await expect(menu).toHaveClass(/is-open/);

			// Without closing on outside clicks only the button itself can close the menu
			await page.evaluate(() => (gia.getComponentFromElement(document.querySelector("#main-menu")).options.closeOnOutsideClick = false));
			await menu.getByRole("button", { name: "Close menu" }).click();
			await expect(menu).not.toHaveClass(/is-open/);
			expect(errors).toEqual([]);
		});

		test("MultipleSelect loads its library and enhances the select", async ({ page }) => {
			const errors = await openDemo(page, tier, "MultipleSelect");
			expect(await page.evaluate(() => window.enhanced)).toEqual(["fruits", "Choose some fruits"]);

			await page.evaluate(() => gia.destroyInstance(document.querySelector("#fruits")));
			expect(await page.evaluate(() => window.enhanced)).toBeUndefined();
			await expect(page.locator("#fruits")).toBeVisible();
			expect(errors).toEqual([]);
		});

		test("the examples leave no listeners behind when destroyed", async ({ page }) => {
			await page.addInitScript(listenerLedger);
			const leaks = {};
			for (const name of standalone) {
				await openDemo(page, tier, name);
				const left = await page.evaluate((n) => {
					const root = document.querySelector(`[data-component="${n}"]`);
					const press = { bubbles: true, pointerId: 1, isPrimary: true, clientX: 20, clientY: 20 };
					// Open and start dragging, so the listeners added on demand are covered as well
					document.querySelector("[data-bottom-sheet-target], [data-offcanvas-target], [data-modal-target]")?.click();
					HTMLElement.prototype.setPointerCapture = () => {};
					for (const el of [root, ...root.querySelectorAll("[data-ref]")]) el.dispatchEvent(new PointerEvent("pointerdown", press));
					return new Promise((resolve) =>
						setTimeout(() => {
							document.querySelectorAll("[data-component]").forEach((el) => gia.destroyInstance(el));
							// Playwright adds its own capturing listeners to the window
							const own = [...liveListeners].filter((l) => l.type !== "DOMContentLoaded" && !(l.target === window && (l.capture || l.type.startsWith("__playwright"))));
							resolve(own.map((l) => `${l.target.constructor.name} ${l.type}`));
						}, 50),
					);
				}, name);
				if (left.length) leaks[name] = left;
			}
			expect(leaks).toEqual({});
		});
	});
}

test("the examples and their demo pages use nothing the mini build lacks", () => {
	const sources = [];
	for (const dir of ["examples", "demo/pages"]) {
		for (const file of fs.readdirSync(path.join(root, dir))) sources.push([`${dir}/${file}`, fs.readFileSync(path.join(root, dir, file), "utf8")]);
	}
	// data-action="event->method" and auto-mounting only exist in the full build
	const offenders = sources.filter(([, code]) => /data-action="[^"]*-(>|&gt;)|autoBindActions|autoMount/.test(code)).map(([file]) => file);
	expect(offenders).toEqual([]);
});
