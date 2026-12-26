const { test, expect } = require("@playwright/test");
const { openExample, fakeClock, frames } = require("./helpers/examples");

// How the examples move: the same at every refresh rate, in step with the input that drives them, and
// without main thread work where the browser can animate by itself. With both builds, like examples.spec.js.

for (const tier of ["full", "mini"]) {
	test.describe(`motion of the examples with the ${tier} build`, () => {
		test("Magnetic moves the same distance at every refresh rate", async ({ browser }) => {
			const results = [];
			for (const hz of [60, 144, 360]) {
				const page = await browser.newPage();
				await openExample(
					page, tier, "Magnetic",
					`<div data-component="Magnetic" style="display:inline-block;padding:20px"><button data-ref="element" style="width:200px;height:80px">x</button></div>`,
					{ before: fakeClock },
				);
				results.push(await page.evaluate((hz) => {
					const element = document.querySelector("[data-component]");
					const x = () => new DOMMatrix(element.firstElementChild.style.transform).m41;
					const send = (type, clientX) =>
						element.dispatchEvent(new PointerEvent(type, { clientX, clientY: 60, pointerType: "mouse", bubbles: true }));
					send("pointerenter", 120);
					send("pointermove", 220);
					runFrames(hz, 100);
					const following = x();
					runFrames(hz, 1500);
					send("pointerleave", 300);
					runFrames(hz, 100);
					return [following, x()];
				}, hz));
				await page.close();
			}
			const [reference, ...others] = results;
			expect(Math.abs(reference[0])).toBeGreaterThan(10);
			expect(Math.abs(reference[1])).toBeGreaterThan(10);
			// 100ms are 14.4 frames at 144Hz, so that one is measured slightly earlier
			for (const result of others) {
				expect(Math.abs(result[0] - reference[0])).toBeLessThan(1.5);
				expect(Math.abs(result[1] - reference[1])).toBeLessThan(1.5);
			}
		});

		test("CustomCursor measures the magnetic elements once per frame, and not because of itself", async ({ page }) => {
			const buttons = Array.from({ length: 20 }, (_, i) => `<button data-magnetic id="b${i}" style="display:block;width:100px;height:20px;margin:0 0 0 400px;border-radius:7px">b</button>`).join("");
			await openExample(page, tier, "CustomCursor", `<p id="text" data-cursor-text="Read" style="margin:0;height:40px;width:200px">text</p>${buttons}
				<div data-component="CustomCursor"><div data-ref="dot"><span data-ref="text"></span></div></div>`, {
				css: "[data-component] { position: fixed; inset: 0 auto auto 0 } .moved { padding-top: 60px }",
				before: () => {
					window.measured = 0;
					const measure = Element.prototype.getBoundingClientRect;
					Element.prototype.getBoundingClientRect = function () {
						if (this.id === "b0") window.measured++;
						return measure.call(this);
					};
				},
			});
			const measuredBy = async (action) => {
				await frames(page, 4);
				await page.evaluate(() => (window.measured = 0));
				await action();
				await frames(page, 4);
				return page.evaluate(() => window.measured);
			};
			const top = () => page.evaluate(() => gia.getComponentFromElement(document.querySelector("[data-component]")).cachedMagneticElements[0].bounds.top);
			const state = page.locator("[data-component]");

			// Every change comes with a callback of the observer
			expect(await measuredBy(() => page.evaluate(async () => {
				for (let i = 0; i < 5; i++) {
					document.querySelector("#text").classList.toggle(`x${i}`);
					await new Promise((r) => queueMicrotask(() => queueMicrotask(r)));
				}
			}))).toBe(1);

			// The cursor changes its own content, and marks the element that it pulls
			expect(await measuredBy(async () => {
				await page.mouse.move(100, 20);
				await expect(state).toHaveAttribute("data-cursor-state", "text");
				await expect(page.locator("[data-ref=text]")).toHaveText("Read");
				await page.mouse.move(450, 50, { steps: 3 });
				await expect(state).toHaveAttribute("data-cursor-state", "magnetic");
				await expect(page.locator("#b0")).toHaveClass("is-magnetic-active");
				await page.mouse.move(100, 400);
				await expect(page.locator("#b0")).not.toHaveClass("is-magnetic-active");
			})).toBe(0);
			await expect(page.locator("[data-ref=dot]")).not.toHaveAttribute("style", /border-radius: 7px/);

			// But everything that moves the elements still counts
			expect(await top()).toBe(40);
			expect(await measuredBy(() => page.evaluate(() => document.querySelector("#text").classList.add("moved")))).toBeGreaterThan(0);
			expect(await top()).toBe(100);
			expect(await measuredBy(() => page.evaluate(() => document.body.insertAdjacentHTML("afterbegin", `<div style="height:10px"></div>`)))).toBeGreaterThan(0);
			expect(await top()).toBe(110);
			await page.mouse.move(450, 120, { steps: 3 });
			await expect(page.locator("[data-ref=dot]")).toHaveAttribute("style", /border-radius: 7px/);
			expect(await page.evaluate(() => document.querySelector("#b0").dataset.cachedBorderRadius)).toBeUndefined();
		});

		const imageHolder = (options, wrapper = "") => `
			<div style="height:900px" id="above"></div>
			<div style="${wrapper}"><div data-component="ImageHolder" data-options='${JSON.stringify(options)}' style="position:relative;overflow:hidden;width:400px;height:300px">
				<img data-ref="img" width="400" height="300" style="position:absolute;width:100%" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='3'/%3E">
			</div></div>
			<div style="height:3000px" id="below"></div>`;

		// The offset of the image, and the one it should have at the current scroll position
		const readParallax = (page) =>
			page.evaluate(() => {
				const img = document.querySelector("img");
				const rect = img.parentElement.getBoundingClientRect();
				const progress = Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight + rect.height)));
				return {
					actual: new DOMMatrix(getComputedStyle(img).transform).m42,
					expected: (progress - 0.5) * (0.3 / 1.3) * img.offsetHeight,
					usesTimeline: img.getAnimations().some((a) => a.timeline instanceof window.ScrollTimelineType),
				};
			});

		const keepTimelineType = () => (window.ScrollTimelineType = window.ScrollTimeline);
		const withoutTimelines = () => {
			window.ScrollTimelineType = window.ScrollTimeline;
			window.ScrollTimeline = undefined;
		};

		for (const [label, before, wrapper, usesTimeline] of [
			["with a scroll timeline", keepTimelineType, "", true],
			["with a scroll timeline inside overflow: hidden", keepTimelineType, "overflow:hidden", true],
			["with scroll events", withoutTimelines, "", false],
		]) {
			test(`ImageHolder places the image ${label}`, async ({ page }) => {
				await openExample(page, tier, "ImageHolder", imageHolder({ parallaxSpeed: 0.3 }, wrapper), { before });
				const check = async () => {
					await frames(page, 3);
					const result = await readParallax(page);
					expect(Math.abs(result.actual - result.expected)).toBeLessThan(0.1);
					expect(result.usesTimeline).toBe(usesTimeline);
				};
				for (const y of [350, 700, 1100]) {
					await page.evaluate((top) => scrollTo(0, top), y);
					await check();
				}
				// Content above that changes its height moves the element without scrolling
				await page.evaluate(() => (document.querySelector("#above").style.height = "1000px"));
				await check();
			});
		}

		test("ImageHolder places the image on a page that is too short to scroll", async ({ page }) => {
			await openExample(page, tier, "ImageHolder", imageHolder({ parallaxSpeed: 0.3 }), {
				before: keepTimelineType, css: "#above { height: 100px !important } #below { display: none }",
			});
			await frames(page, 4);
			const { actual, expected } = await readParallax(page);
			expect(Math.abs(expected)).toBeGreaterThan(1);
			expect(Math.abs(actual - expected)).toBeLessThan(0.1);
		});

		test("ImageHolder leaves the image in place when it is destroyed", async ({ page }) => {
			await openExample(page, tier, "ImageHolder", imageHolder({ parallaxSpeed: 0.3 }), { before: keepTimelineType });
			await page.evaluate(() => scrollTo(0, 700));
			await frames(page, 4);
			await page.evaluate(() => gia.destroyInstance(document.querySelector("[data-component]")));
			const { actual, expected, usesTimeline } = await readParallax(page);
			expect(usesTimeline).toBe(false);
			expect(Math.abs(actual - expected)).toBeLessThan(0.1);
		});

		const marquee = (options) =>
			`<div data-component="Marquee" data-options='${JSON.stringify(options)}' style="display:flex;overflow:hidden;height:100px">
				<div data-ref="track" style="display:flex">${`<div style="flex-shrink:0;width:130.4px">Item</div>`.repeat(5)}</div>
			</div>`;
		const trackPosition = () => new DOMMatrix(getComputedStyle(document.querySelector("[data-ref=track]")).transform).m41;

		test("Marquee needs no JavaScript while its speed is constant", async ({ page }) => {
			await openExample(page, tier, "Marquee", marquee({ speed: 2 }), {
				before: () => {
					const request = window.requestAnimationFrame.bind(window);
					window.frameRequests = 0;
					window.requestAnimationFrame = (callback) => (window.frameRequests++, request(callback));
				},
			});
			await page.waitForFunction(() => document.querySelector("[data-ref=track]").getAnimations().length);
			const read = () =>
				page.evaluate((position) => ({ x: eval(position)(), time: document.timeline.currentTime, requests: frameRequests }), `(${trackPosition})`);
			const start = await read();
			await page.waitForTimeout(300);
			const end = await read();
			expect(end.requests).toBe(start.requests);
			// 2px per 60Hz frame, to the left
			expect((start.x - end.x) / (end.time - start.time)).toBeCloseTo(2 / (1000 / 60), 2);
		});

		test("Marquee doesn't jump when it changes its speed", async ({ page }) => {
			await openExample(page, tier, "Marquee", marquee({ speed: 2, pauseOnHover: true }));
			await page.mouse.move(500, 400);
			await page.waitForFunction(() => document.querySelector("[data-ref=track]").getAnimations().length);
			await page.evaluate((position) => {
				const read = eval(position);
				const width = document.querySelector("[data-ref=track]").firstElementChild.offsetWidth;
				// Read after all callbacks of the frame
				const { port1, port2 } = new MessageChannel();
				let last = null;
				window.speeds = [];
				port1.onmessage = ({ data: time }) => {
					const x = read();
					// Shortest way, because the track starts over after one width
					const moved = last && ((x - last.x + width * 1.5) % width) - width / 2;
					if (last && time > last.time) speeds.push((moved / (time - last.time)) * (1000 / 60));
					last = { x, time };
				};
				const loop = (time) => {
					port2.postMessage(time);
					requestAnimationFrame(loop);
				};
				requestAnimationFrame(loop);
			}, `(${trackPosition})`);
			await page.waitForTimeout(150);
			await page.mouse.move(500, 50);
			await page.waitForTimeout(1200); // Slows down to half the speed, then the animation takes over again
			const speeds = await page.evaluate(() => window.speeds);
			expect(speeds.length).toBeGreaterThan(20);
			expect(Math.min(...speeds)).toBeGreaterThan(-2.1);
			expect(Math.max(...speeds)).toBeLessThan(-0.9);
			expect(speeds.at(-1)).toBeCloseTo(-1, 1);
		});

		for (const direction of ["left", "right"]) {
			test(`Marquee to the ${direction} speeds up while the page scrolls, and turns around when it scrolls up`, async ({ page }) => {
				await openExample(page, tier, "Marquee", `<div style="height:3000px">${marquee({ speed: 2, direction, reactToScroll: true })}</div>`);
				const component = () => page.evaluate(() => {
					const { scrollVelocity, speedMultiplier, baseSpeed, turn, animation } = gia.getComponentFromElement(document.querySelector("[data-component]"));
					// Positive along the direction in the options
					const sign = Math.sign(baseSpeed);
					return { boost: scrollVelocity * sign, speed: baseSpeed * speedMultiplier * sign, turn, isResting: !!animation };
				});
				const rests = () => expect.poll(async () => (await component()).isResting).toBe(true);
				const scrollBy = (y) => page.evaluate(async (y) => {
					scrollBy(0, y);
					for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
				}, y);
				await rests();
				expect((await component()).speed).toBe(2);

				await scrollBy(80);
				expect((await component()).boost).toBeGreaterThan(5);
				await rests();
				expect((await component()).speed).toBe(2);

				await scrollBy(-40);
				expect((await component()).boost).toBeLessThan(-2);
				await rests();
				expect((await component()).speed).toBe(-2);
				const position = () => page.evaluate((position) => eval(position)(), `(${trackPosition})`);
				const before = await position();
				await page.waitForTimeout(100);
				expect(Math.sign((await position()) - before)).toBe(direction === "left" ? 1 : -1);

				// A jump to the end of the page doesn't make it race
				await scrollBy(3000);
				const { boost, turn } = await component();
				expect(turn).toBe(1);
				expect(boost).toBeGreaterThan(20);
				expect(boost).toBeLessThanOrEqual(100);
			});
		}

		test("Marquee ignores the bounce at both ends of the page in iOS", async ({ page }) => {
			await openExample(page, tier, "Marquee", `<div style="height:3000px">${marquee({ speed: 2, reactToScroll: true })}</div>`);
			const turns = await page.evaluate(() => {
				const component = gia.getComponentFromElement(document.querySelector("[data-component]"));
				// 2400 is the end of the page
				return [2300, 2400, 2460, 2410, 2400, 2300, 0, -50, -10, 0].map((scroll) => (component.handleScroll({ scroll }), component.turn));
			});
			expect(turns).toEqual([1, 1, 1, 1, 1, -1, -1, -1, -1, -1]);
		});

		test("Marquee stays under the pointer during a drag, and stops if it is held still", async ({ page }) => {
			await openExample(page, tier, "Marquee", marquee({ speed: 2 }), { before: fakeClock });
			// Observers follow the real frames of the browser, everything else the fake ones
			await expect.poll(() => page.evaluate(() => (runFrames(60, 100), !!gia.getComponentFromElement(document.querySelector("[data-component]")).contentWidth))).toBe(true);
			const result = await page.evaluate(() => {
				const element = document.querySelector("[data-component]");
				const component = gia.getComponentFromElement(element);
				const read = () => new DOMMatrix(component.ref.track.style.transform).m41;
				const send = (type, clientX) => {
					const event = new PointerEvent(type, { clientX, clientY: 50, button: 0, pointerType: "touch", bubbles: true });
					Object.defineProperty(event, "timeStamp", { value: performance.now() });
					element.dispatchEvent(event);
				};
				component.isNear = true;
				component.wake();
				runFrames(60, 100);
				send("pointerdown", 500);
				runFrames(60, 17);
				const start = read();
				const distances = [];
				for (let i = 1; i <= 10; i++) {
					send("pointermove", 500 - i * 5);
					runFrames(60, 17);
					distances.push(Math.round((start - read()) * 10) / 10);
				}
				runFrames(60, 500);
				send("pointerup", 450);
				return { distances, momentum: component.scrollVelocity };
			});
			expect(result.distances).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
			expect(result.momentum).toBe(0);
		});

		// The frame that belongs to the click is the first chance to show anything
		for (const [name, body, isOpen] of [
			["OffCanvasMenu", `<button data-offcanvas-target="x">Open</button><div data-component="OffCanvasMenu" id="x" data-options='{"trapBackButton":false}'></div>`, `document.querySelector("#x").classList.contains("is-open")`],
			["Modal", `<button data-modal-target="x">Open</button><dialog data-component="Modal" id="x" data-options='{"trapBackButton":false}'></dialog>`, `document.querySelector("#x").open`],
		]) {
			test(`${name} opens and closes in the frame of the input`, async ({ page }) => {
				await openExample(page, tier, name, `<main><p>Content</p></main>${body}`);
				await frames(page, 2);
				const states = await page.evaluate(async (isOpen) => {
					const component = gia.getComponentFromElement(document.querySelector("#x"));
					// Registered after the task of the component, so it runs behind it in the same frame
					const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
					document.querySelector("button").click();
					await nextFrame();
					const states = [eval(isOpen)];
					await nextFrame();
					await nextFrame();
					component.setState({ isOpen: false });
					await nextFrame();
					return [...states, eval(isOpen)];
				}, isOpen);
				expect(states).toEqual([true, false]);
			});
		}

		test("OffCanvasMenu blocks the content behind it, also when it is toggled quickly", async ({ page }) => {
			await openExample(page, tier, "OffCanvasMenu", `<main><p>Content</p></main><div data-component="OffCanvasMenu" id="x" data-options='{"trapBackButton":false}'></div>`);
			const isInert = () => page.evaluate(() => document.querySelector("main").inert);
			const toggle = (...values) =>
				page.evaluate(async (values) => {
					for (const isOpen of values) {
						gia.getComponentFromElement(document.querySelector("#x")).setState({ isOpen });
						await new Promise((r) => requestAnimationFrame(r));
					}
					for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
				}, values);
			await toggle(true);
			expect(await isInert()).toBe(true);
			await toggle(false, true);
			expect(await isInert()).toBe(true);
			await toggle(false);
			expect(await isInert()).toBe(false);
			await toggle(true, false);
			expect(await isInert()).toBe(false);
		});

		const accordions = (options) =>
			`<section>${["a", "b"].map((id) => `<details id="${id}" data-component="Accordion" data-options='${JSON.stringify(options)}'><summary>${id}</summary><div class="content" style="height:200px"></div></details>`).join("")}</section>`;
		const accordionCss = `
			:root { interpolate-size: allow-keywords }
			details::details-content { height: 0; overflow: clip; display: block; transition: height 0.3s, content-visibility 0.3s allow-discrete }
			details[open]::details-content { height: auto }`;

		test("Accordion closes the other items in the same frame", async ({ page }) => {
			await openExample(page, tier, "Accordion", accordions({ closeOthers: true }), { css: accordionCss });
			await frames(page, 2);
			const open = () => [...document.querySelectorAll("details")].map((el) => el.open);
			expect(await page.evaluate((open) => (document.querySelector("#a summary").click(), eval(open)()), `(${open})`)).toEqual([true, false]);
			await frames(page, 3);
			expect(await page.evaluate((open) => (document.querySelector("#b summary").click(), eval(open)()), `(${open})`)).toEqual([false, true]);
			// The name is only borrowed
			await page.evaluate(() => document.querySelectorAll("details").forEach((el) => gia.destroyInstance(el)));
			await expect(page.locator("details[name]")).toHaveCount(0);
		});

		test("Accordion without closeOthers keeps the other items open", async ({ page }) => {
			await openExample(page, tier, "Accordion", accordions({}), { css: accordionCss });
			await page.click("#a summary");
			await page.click("#b summary");
			await frames(page, 4);
			await expect(page.locator("details[open]")).toHaveCount(2);
		});

		test("Accordion refreshes the layout of the page after its transition, not during it", async ({ page }) => {
			await openExample(page, tier, "Accordion", accordions({}), { css: accordionCss });
			await frames(page, 2);
			await page.evaluate(() => {
				window.heights = [];
				addEventListener("resize", () => heights.push(document.querySelector("#a").offsetHeight));
			});
			await page.click("#a summary");
			await expect.poll(() => page.evaluate(() => heights.length)).toBe(1);
			const [height] = await page.evaluate(() => heights);
			expect(height).toBe(await page.evaluate(() => document.querySelector("#a summary").offsetHeight + 200));
		});

		test("Accordion animates in the frame of the click without interpolate-size", async ({ page }) => {
			await openExample(page, tier, "Accordion", accordions({ closeOthers: true, animationDuration: 200 }), {
				before: () => {
					const supports = CSS.supports.bind(CSS);
					CSS.supports = (property, value) => (property === "interpolate-size" ? false : supports(property, value));
				},
			});
			await frames(page, 2);
			const click = (id) =>
				page.evaluate((id) => {
					document.querySelector(`#${id} summary`).click();
					return [...document.querySelectorAll("details")].map((el) => el.getAnimations().map((a) => a.effect.getKeyframes().map((k) => parseFloat(k.height))));
				}, id);
			const closed = await page.evaluate(() => document.querySelector("#a").offsetHeight);
			expect(await click("a")).toEqual([[[closed, closed + 200]], []]);
			await expect.poll(() => page.evaluate(() => document.querySelector("#a").getAnimations().length)).toBe(0);
			// Opens one item and closes the other one at the same time
			expect(await click("b")).toEqual([[[closed + 200, closed]], [[closed, closed + 200]]]);
			await expect(page.locator("details[open]")).toHaveCount(1);
			await expect(page.locator("#b")).toHaveJSProperty("open", true);
			await expect(page.locator("#b")).toHaveJSProperty("style.overflow", "");
		});

		test("Accordion opens at once and doesn't scroll smoothly with prefers-reduced-motion", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			await page.goto(`file://${__dirname}/helpers/blank.html#b`);
			await openExample(page, tier, "Accordion", accordions({ closeOthers: true }), {
				before: () => {
					const supports = CSS.supports.bind(CSS);
					CSS.supports = (property, value) => (property === "interpolate-size" ? false : supports(property, value));
					window.scrolls = [];
					Element.prototype.scrollIntoView = function (options) { window.scrolls.push([this.id, options.behavior]); };
				},
			});
			// The URL opens this one
			await expect.poll(() => page.evaluate(() => window.scrolls)).toEqual([["b", "auto"]]);
			await expect(page.locator("details[open]")).toHaveCount(1);
			const click = (id) =>
				page.evaluate((id) => {
					document.querySelector(`#${id} summary`).click();
					return [...document.querySelectorAll("details")].map((el) => [el.open, el.getAnimations().length]);
				}, id);
			expect(await click("a")).toEqual([[true, 0], [false, 0]]);
			await frames(page, 3);
			expect(await click("a")).toEqual([[false, 0], [false, 0]]);
			await expect(page.locator("#a")).toHaveJSProperty("style.overflow", "");
			await expect(page.locator("details.is-closing")).toHaveCount(0);

			await page.emulateMedia({ reducedMotion: "no-preference" });
			await frames(page, 3);
			expect(await click("b")).toEqual([[false, 0], [true, 1]]);
		});

		test("BottomSheet closes with a flick, but not after the pointer was held still", async ({ page }) => {
			await openExample(
				page, tier, "BottomSheet",
				`<div data-component="BottomSheet" id="x" data-options='{"trapBackButton":false}'><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1" style="height:400px">Drawer</div></div>`,
			);
			const drag = (hold) =>
				page.evaluate(async (hold) => {
					const frames = async (n) => {
						for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
					};
					const component = gia.getComponentFromElement(document.querySelector("#x"));
					component.setState({ isOpen: true });
					await frames(4);
					// 1px per 1ms, as reported by a pointer with 1000Hz
					let time = 1000;
					const send = (type, clientY) => {
						const event = new PointerEvent(type, { clientX: 50, clientY, button: 0, pointerId: 1, isPrimary: true, pointerType: "touch", bubbles: true, cancelable: true });
						Object.defineProperty(event, "timeStamp", { value: time });
						component.ref.drawer.dispatchEvent(event);
					};
					send("pointerdown", 100);
					await frames(3);
					for (let i = 1; i <= 60; i++) {
						time += 1;
						send("pointermove", 100 + i);
					}
					time += hold;
					send("pointerup", 160);
					await frames(3);
					return component.state.isOpen;
				}, hold);
			expect(await drag(1)).toBe(false);
			expect(await drag(300)).toBe(true);
		});

		test("VideoHolder loads the video before it scrolls into view", async ({ page }) => {
			const video = (id, options) => `<div data-component="VideoHolder" id="${id}" data-options='${JSON.stringify(options)}'><video data-ref="video" muted playsinline preload="none" width="300" height="200"></video></div>`;
			await openExample(page, tier, "VideoHolder", `<div style="height:1000px"></div>${video("near", {})}${video("hover", { playOnHover: true })}<div style="height:2000px"></div>${video("far", {})}`);
			const preload = (id) => page.evaluate((id) => document.querySelector(`#${id} video`).preload, id);
			await expect.poll(() => preload("near")).toBe("auto");
			expect(await preload("far")).toBe("none");
			expect(await preload("hover")).toBe("none");
		});
	});
}
