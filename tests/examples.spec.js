const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { frames } = require("./helpers/examples");

// The examples must work with the mini build too, so every test here runs the demo page against both.
const root = path.join(__dirname, "..");

// The CDN libraries are not available offline: a callable Proxy stands in for the whole Matter.js API,
// and Engine.update() records how much time is simulated.
const matterStub = `
	const any = () => new Proxy(function () {}, { get: (t, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => 0 : (t[k] ??= any())), apply: any });
	window.Matter = any();
	window.Matter.Render = { create: ({ element, canvas, options }) => (element?.appendChild(canvas), { canvas, options, bounds: { max: {} } }), world() {} };
	window.simulated = 0;
	window.Matter.Engine = { create: any, update: (engine, delta) => (window.simulated += delta), clear() {} };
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

// Examples that need no CDN library
const standalone = [
	"Accordion", "BottomSheet", "ClipboardCopy", "CountUp", "CustomCursor", "Header", "ImageComparison", "ImageHolder",
	"Magnetic", "Marquee", "Modal", "MultiStepForm", "OffCanvasMenu", "PongGame", "Reveal", "ScrollEffect", "SplitText",
	"Tabs", "ThemeToggle", "Toaster", "TodoApp", "TooltipNative", "UploadField", "VideoHolder", "VideoPlayer",
];

// The preview of the demo page, without the page around it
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
	await page.goto("file://" + path.join(root, `demo/preview/${name}.html`));
	// Some examples wait until they are near the viewport
	await page.locator(`[data-component="${name}"]`).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
	await page.waitForFunction((n) => {
		const el = document.querySelector(`[data-component="${n}"]`);
		return window.gia?.getComponentFromElement(el)?.isMounted;
	}, name);
	return errors;
};

// Collects in window.animated which CSS properties are animated in the elements that match `selector`
const recordTransitions = (selector) => {
	window.animated = new Set();
	document.addEventListener("transitionrun", () => {
		for (const { effect, transitionProperty } of document.getAnimations()) {
			// "display" and "overlay" only switch, and without a duration it is a delayed change
			if (!transitionProperty || /display|overlay/.test(transitionProperty) || !effect.getTiming().duration) continue;
			if (effect.target.matches(selector)) window.animated.add(transitionProperty);
		}
	});
};
const transitionsEnd = async (page) => {
	await frames(page, 5);
	await page.waitForFunction(() => !document.getAnimations().some((a) => a.transitionProperty && a.playState === "running"));
};
// What was animated by `action`
const animatedBy = async (page, action) => {
	await page.evaluate(() => window.animated.clear());
	await action();
	await transitionsEnd(page);
	return page.evaluate(() => [...window.animated]);
};
const pressEscape = (page) => page.keyboard.press("Escape");
const toast = (page) => page.evaluate(() => gia.eventbus.emit("toast", { title: "Saved" }));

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
			await expect(page.locator(".physics-canvas + .physics-content")).toHaveCount(1); // the shapes stay behind the text
			const button = page.locator(".physics-content button");
			// The simulated time in relation to the time that has passed: with every refresh rate the same
			const speed = () =>
				page.evaluate(async () => {
					const frame = () => new Promise((r) => requestAnimationFrame(r));
					const start = await frame();
					const before = window.simulated;
					let end = start;
					while (end - start < 200) end = await frame();
					return Math.round(((window.simulated - before) / (end - start)) * 10) / 10;
				});
			await expect.poll(speed).toBe(1);

			await button.click();
			await expect.poll(speed).toBe(0);
			await expect(button).toHaveAttribute("aria-pressed", "true");

			await button.click();
			await expect.poll(speed).toBe(1);
			await expect(button).toHaveAttribute("aria-pressed", "false");

			// Only the given colours, or a random one for every shape without any
			const colors = await page.evaluate(() => {
				const component = gia.getComponentFromElement(document.querySelector("[data-component=MatterPhysicsBackground]"));
				const pick = (options) => ((component.options.colors = options), Array.from({ length: 20 }, () => component._getRandomColor()));
				return { given: [...new Set(pick(["#123456"]))], random: pick([]) };
			});
			expect(colors.given).toEqual(["#123456"]);
			for (const color of colors.random) expect(color).toMatch(/^hsl\(\d+, 80%, 60%\)$/);
			expect(errors).toEqual([]);
		});

		test("FilterableList filters with its buttons, the select and the search field", async ({ page }) => {
			const errors = await openDemo(page, tier, "FilterableList");
			const list = page.locator('[data-component="FilterableList"]');
			const items = list.locator('[data-ref="item"]:visible');
			await expect(items).toHaveCount(12);
			await list.getByRole("button", { name: "Circle" }).click();
			await expect(items).toHaveCount(4);
			await list.locator("#color-select").selectOption("blue");
			await expect(items).toHaveCount(1);
			await list.getByRole("button", { name: "All Shapes" }).click();
			await list.locator("#color-select").selectOption("");
			await expect(items).toHaveCount(12);
			await list.locator("#search-name").fill("Apple");
			await expect(items).toHaveCount(1);
			// The names are only needed during a transition
			await expect.poll(() => list.evaluate((el) => el.querySelectorAll('[style*="view-transition-name"]').length)).toBe(0);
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

		for (const [name, selector, show, hide, moving] of [
			["Modal", "dialog", (page) => page.click("[data-modal-target]"), pressEscape, ["opacity", "transform"]],
			["OffCanvasMenu", "#main-menu", (page) => page.click("[data-offcanvas-target]"), pressEscape, ["transform"]],
			["BottomSheet", "[data-ref=drawer], [data-bottom-sheet-wrapper]", (page) => page.click("[data-bottom-sheet-target]"), pressEscape, ["border-radius", "transform"]],
			["Toaster", ".gia-toast", toast, pressEscape, ["opacity", "transform"]],
		]) {
			test(`${name} opens and closes without moving with prefers-reduced-motion`, async ({ page }) => {
				const errors = await openDemo(page, tier, name);
				await page.evaluate(recordTransitions, selector);
				for (const [reducedMotion, properties] of [["no-preference", moving], ["reduce", ["opacity"]]]) {
					await page.emulateMedia({ reducedMotion });
					// The new setting has its own closed state, for example an opacity of 0
					await transitionsEnd(page);
					for (const act of [show, hide]) {
						const animated = await animatedBy(page, () => act(page));
						expect([...new Set(animated.map((property) => property.replace(/border-.*radius/, "border-radius")))].sort()).toEqual(properties);
					}
				}
				expect(errors).toEqual([]);
			});
		}

		test("Accordion opens and closes at once with prefers-reduced-motion", async ({ page }) => {
			await openDemo(page, tier, "Accordion");
			await page.evaluate(recordTransitions, "#faq-2 .accordion-icon *");
			const item = page.locator("#faq-2");
			for (const [reducedMotion, isAnimated] of [["no-preference", true], ["reduce", false]]) {
				await page.emulateMedia({ reducedMotion });
				for (const isOpen of [true, false]) {
					// Chrome reports no transitions of ::details-content, but the height tells
					const animated = await animatedBy(page, () => item.evaluate(async (el) => {
						el.querySelector("summary").click();
						await new Promise((r) => requestAnimationFrame(r));
						window.firstHeight = el.offsetHeight;
					}));
					expect(animated).toEqual(isAnimated ? ["transform"] : []);
					await expect(item).toHaveJSProperty("open", isOpen);
					await page.waitForTimeout(isAnimated ? 600 : 0);
					expect(await item.evaluate((el) => window.firstHeight === el.offsetHeight)).toBe(!isAnimated);
				}
			}
		});

		test("BottomSheet animates from where it was released, and only fades with prefers-reduced-motion", async ({ page }) => {
			await openDemo(page, tier, "BottomSheet");
			await page.evaluate(recordTransitions, "[data-ref=drawer]");
			const drag = async (distance) => {
				const { x, y } = await page.locator("[data-ref=handle]").boundingBox();
				await page.mouse.move(x + 5, y + 2);
				await page.mouse.down();
				await frames(page, 3);
				await page.mouse.move(x + 5, y + 2 + distance, { steps: 5 });
				await page.waitForTimeout(150); // Not a flick
			};
			const release = () => animatedBy(page, () => page.mouse.up());
			for (const [reducedMotion, snapBack, close] of [["no-preference", ["transform"], ["transform"]], ["reduce", [], ["opacity"]]]) {
				await page.emulateMedia({ reducedMotion });
				await animatedBy(page, () => page.click("[data-bottom-sheet-target]"));
				await drag(60);
				expect(await release()).toEqual(snapBack);
				await drag(400);
				expect(await release()).toEqual(close);
				await expect(page.locator("#my-sheet")).toHaveAttribute("data-is-open", "false");
			}
		});

		test("Toaster fades a swiped toast out where it was released with prefers-reduced-motion", async ({ page }) => {
			await openDemo(page, tier, "Toaster");
			await page.evaluate(recordTransitions, ".gia-toast");
			for (const [reducedMotion, properties, offset] of [["no-preference", ["opacity", "transform"], "100%"], ["reduce", ["opacity"], "80px"]]) {
				await page.emulateMedia({ reducedMotion });
				await animatedBy(page, () => toast(page));
				const el = await page.waitForSelector(".gia-toast"); // Still there once the toast is removed
				const { x, y } = await el.boundingBox();
				await page.mouse.move(x + 100, y + 20);
				await page.mouse.down();
				await page.mouse.move(x + 180, y + 20, { steps: 4 });
				expect((await animatedBy(page, () => page.mouse.up())).sort()).toEqual(properties);
				expect(await el.evaluate((toast) => toast.style.getPropertyValue("--swipe-amount-x"))).toBe(offset);
				await expect(page.locator(".gia-toast")).toHaveCount(0);
			}
		});

		test("Toaster goes on after the toast under the pointer was dismissed", async ({ page }) => {
			await openDemo(page, tier, "Toaster");
			const emit = (title, duration) => page.evaluate((options) => gia.eventbus.emit("toast", options), { title, duration });
			for (const others of [0, 1]) {
				if (others) await emit("Other", 300);
				await emit("Hovered", 60000);
				await page.locator(".gia-toast", { hasText: "Hovered" }).hover();
				await expect(page.locator(".gia-toaster")).toHaveAttribute("data-is-expanded", "true");
				await pressEscape(page);
				await expect(page.locator(".gia-toast", { hasText: "Hovered" })).toHaveCount(0);
				await page.mouse.move(10, 10, { steps: 3 });
				await emit("Next", 300);
				await expect(page.locator(".gia-toast", { hasText: "Next" })).toHaveCount(1);
				await expect(page.locator(".gia-toast")).toHaveCount(0);
				await expect(page.locator(".gia-toaster")).toHaveAttribute("data-is-expanded", "false");
			}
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
				// Its listeners are on the shared popover, which is removed with the last trigger, and there is a
				// single one for the Escape key on the window
				if (name === "TooltipNative") continue;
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

		test("the examples report no errors when they are destroyed while tasks are scheduled", async ({ page }) => {
			test.slow(); // loads every demo page
			const failed = {};
			for (const name of standalone) {
				await openDemo(page, tier, name);
				const errors = await page.evaluate(async (n) => {
					const errors = [];
					console.error = (...args) => errors.push(args.map((a) => a?.message ?? a).join(" "));
					window.addEventListener("error", (e) => errors.push(e.message));
					const frames = async (count) => {
						for (let i = 0; i < count; i++) await new Promise((r) => requestAnimationFrame(r));
					};
					HTMLElement.prototype.setPointerCapture = () => {};
					// Depending on the browser, writing to the real clipboard is not permitted here
					navigator.clipboard.writeText = async () => {};
					const root = document.querySelector(`[data-component="${n}"]`);
					// Destroyed in the same frame as the interaction, and one or two frames into its follow-up tasks
					for (const delay of [0, 1, 2]) {
						document.querySelector("[data-bottom-sheet-target], [data-offcanvas-target], [data-modal-target]")?.click();
						for (const el of [root, ...root.querySelectorAll("[data-ref], button, summary, input")]) {
							if (el.matches("a, form, [type=submit], [type=file]")) continue;
							el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, isPrimary: true, clientX: 20, clientY: 20 }));
							el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
							el.dispatchEvent(new Event("input", { bubbles: true }));
						}
						await frames(delay);
						document.querySelectorAll("[data-component]").forEach((el) => gia.destroyInstance(el));
						await frames(4);
						if (!root.isConnected) break;
						gia.loadComponents();
						await frames(4);
					}
					// Some pages also show a Tooltip, whose CDN library is not available here
					return [...new Set(errors)].filter((message) => !message.startsWith("Tooltip:"));
				}, name);
				if (errors.length) failed[name] = errors;
			}
			expect(failed).toEqual({});
		});

		// The examples also change things around their element: those are undone even after a destroy
		const frames = (page, count) =>
			page.evaluate(async (n) => {
				for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
			}, count);

		test("OffCanvasMenu unlocks the page when it is destroyed right after closing", async ({ page }) => {
			await openDemo(page, tier, "OffCanvasMenu");
			await page.click('[data-offcanvas-target="main-menu"]');
			await expect(page.locator("html")).toHaveClass(/off-canvas-menu-open/);
			await page.evaluate(async () => {
				const menu = document.querySelector("#main-menu");
				const component = gia.getComponentFromElement(menu);
				await new Promise((r) => {
					const { stateChange } = component;
					component.stateChange = (changes) => {
						stateChange.call(component, changes);
						gia.destroyInstance(menu); // its tasks run in the next frame
						r();
					};
					component.setState({ isOpen: false });
				});
			});
			await frames(page, 3);
			await expect(page.locator("html")).not.toHaveClass(/off-canvas-menu-open/);
			await expect(page.locator("#main-menu")).toHaveAttribute("aria-hidden", "true");
			await expect(page.locator('[data-offcanvas-target="main-menu"]').first()).toHaveAttribute("aria-expanded", "false");
		});

		for (const wait of [1, 2, 4]) {
			test(`FilterableList cleans up <html> when destroyed ${wait} frame(s) into a transition`, async ({ page }) => {
				await openDemo(page, tier, "FilterableList");
				const styles = () => page.evaluate(() => document.head.querySelectorAll("style").length);
				const before = await styles();
				await page.evaluate(async (n) => {
					const list = document.querySelector('[data-component="FilterableList"]');
					gia.getComponentFromElement(list).updateList(true);
					for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
					gia.destroyInstance(list);
				}, wait);
				await expect.poll(() => page.evaluate(() => document.documentElement.style.viewTransitionName)).toBe("");
				await expect.poll(styles).toBe(before);
			});
		}

		// Destroyed while open, or in the same frame as opening or closing
		const overlays = {
			BottomSheet: "[data-bottom-sheet-target]",
			Modal: "[data-modal-target]",
			OffCanvasMenu: "[data-offcanvas-target]",
		};
		for (const [name, trigger] of Object.entries(overlays)) {
			for (const moment of ["while open", "while opening", "while closing"]) {
				test(`${name} unlocks the page when it is destroyed ${moment}`, async ({ page }) => {
					const errors = await openDemo(page, tier, name);
					const result = await page.evaluate(
						async ([name, trigger, moment]) => {
							const frames = async (count) => {
								for (let i = 0; i < count; i++) await new Promise((r) => requestAnimationFrame(r));
							};
							const inert = () => [...document.querySelectorAll("[inert]")].filter((el) => !el.matches("[data-component]")).length;
							let lenisRuns = true;
							window.lenis = { stop: () => (lenisRuns = false), start: () => (lenisRuns = true) };
							const element = document.querySelector(`[data-component="${name}"]`);
							const component = gia.getComponentFromElement(element);
							const button = document.querySelector(trigger);

							button.click();
							if (moment !== "while opening") await frames(4);
							const wasLocked = !lenisRuns && button.getAttribute("aria-expanded") === "true";
							if (moment === "while closing") component.setState({ isOpen: false });
							else if (moment === "while opening") await frames(1);
							gia.destroyInstance(element);
							await frames(4);

							return {
								wasLocked: moment === "while opening" || wasLocked,
								lenisRuns,
								inert: inert(),
								html: document.documentElement.className,
								overflow: document.body.style.overflow,
								expanded: button.getAttribute("aria-expanded"),
								visible: element.matches(":modal, .is-open, [data-is-open=true]"),
								scaled: !!document.querySelector("[data-bottom-sheet-scaled]"),
							};
						},
						[name, trigger, moment],
					);
					expect(result).toEqual({
						wasLocked: true, lenisRuns: true, inert: 0, html: "", overflow: "", expanded: "false", visible: false, scaled: false,
					});

					// The page can be used again, and a new instance opens and closes as usual
					await page.evaluate(() => {
						history.replaceState(null, "", location.pathname);
						gia.loadComponents();
					});
					const button = page.locator(trigger).first();
					await button.click();
					await expect(button).toHaveAttribute("aria-expanded", "true");
					await page.keyboard.press("Escape");
					await expect(button).toHaveAttribute("aria-expanded", "false");
					expect(errors).toEqual([]);
				});
			}
		}

		test("MultiStepForm goes through its steps and submits the nested Form", async ({ page }) => {
			const errors = await openDemo(page, tier, "MultiStepForm");
			page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
			await page.route("https://httpbin.org/**", (route) =>
				route.fulfill({ json: { success: true }, headers: { "access-control-allow-origin": "*" } }),
			);
			const form = page.locator('[data-component="MultiStepForm"]');
			const steps = form.locator('[data-ref="MultiStepForm:step"]');
			const submit = form.locator('[data-ref="submitBtn"]');
			const next = form.getByRole("button", { name: /Next/ });
			const shown = async (index) => {
				for (let i = 0; i < 3; i++) await expect(steps.nth(i)).toBeVisible({ visible: i === index });
				await expect(form.locator('[data-ref="MultiStepForm:stepIndicator"]').nth(index)).toHaveAttribute("aria-current", "step");
				// Set for the transition only
				await expect.poll(() => form.evaluate((el) => el.style.viewTransitionName)).toBe("");
			};
			await shown(0);
			await next.click(); // the required fields are empty
			await shown(0);
			await page.fill("#ms_name", "Ada");
			await page.fill("#ms_email", "ada@example.com");
			await next.click();
			await shown(1);
			await form.getByRole("button", { name: /Previous/ }).click();
			await shown(0);
			await next.click();
			await shown(1);
			await next.click();
			await shown(2);
			await expect(submit).toBeDisabled();
			await page.check('[name="ms_terms"]');
			await submit.click();
			await expect(form.locator('[data-ref="successMessage"]')).toBeVisible();
			// The form was reset: start again with the first step
			await shown(0);
			await expect(form.locator('[data-ref="MultiStepForm:stepIndicator"]').nth(1)).toBeDisabled();
			expect(errors).toEqual([]);
		});

		test("ThemeToggle applies a new theme even if it is destroyed right after the click", async ({ page }) => {
			await openDemo(page, tier, "ThemeToggle");
			const [expected, attribute] = await page.evaluate(async () => {
				const el = document.querySelector('[data-component="ThemeToggle"]');
				const component = gia.getComponentFromElement(el);
				const { themeAttribute } = component.options;
				return new Promise((resolve) => {
					const { stateChange } = component;
					component.stateChange = (changes) => {
						stateChange.call(component, changes);
						gia.destroyInstance(el);
						resolve([changes.theme, themeAttribute]);
					};
					el.click();
				});
			});
			await frames(page, 3);
			await expect(page.locator("html")).toHaveAttribute(attribute, expected);
		});
	});
}

test("the examples and the demo use nothing the mini build lacks", () => {
	const sources = [];
	for (const dir of ["examples", "demo/preview", "demo/pages", "demo/assets/js"]) {
		for (const file of fs.readdirSync(path.join(root, dir))) sources.push([`${dir}/${file}`, fs.readFileSync(path.join(root, dir, file), "utf8")]);
	}
	// data-action="event->method" and auto-mounting only exist in the full build
	const offenders = sources.filter(([, code]) => /data-action="[^"]*-(>|&gt;)|autoBindActions|autoMount/.test(code)).map(([file]) => file);
	expect(offenders).toEqual([]);
});
