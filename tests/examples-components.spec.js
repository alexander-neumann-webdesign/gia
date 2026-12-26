const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { compile } = require("sass");
const { openExample, fakeClock, frames, accessibilityTree, withoutAnchors, withoutPopover } = require("./helpers/examples");

// What the examples do: reduced motion, input by pointer and keyboard, and cleaning up after themselves.
// With both builds, like examples.spec.js.

const svg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='3'/%3E`;

// Playing needs neither a file nor a codec
const fakePlayback = () => {
	const playing = new WeakSet();
	Object.defineProperty(HTMLMediaElement.prototype, "paused", { get() { return !playing.has(this); } });
	const change = (el, type, method) => (playing[method](el), el.dispatchEvent(new Event(type)));
	HTMLMediaElement.prototype.play = async function () { change(this, "play", "add"); };
	HTMLMediaElement.prototype.pause = function () { change(this, "pause", "delete"); };
};

const recordTransitions = () => {
	window.transitions = [];
	const start = document.startViewTransition.bind(document);
	document.startViewTransition = (update) => {
		const transition = start(update);
		window.transitions.push(transition);
		return transition;
	};
};

// Opens a page with a real URL, for what depends on the hash and the history
const openUrl = async (page, tier, names, body, hash = "", css = "") => {
	const scripts = [`dist/gia.${tier}.umd.js`, ...[names].flat().map((name) => `examples/${name}.js`)].map((file) => `<script>${fs.readFileSync(path.join(__dirname, "..", file), "utf8")}</script>`);
	const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}${scripts.join("")}<script>gia.loadComponents()</script></body></html>`;
	await page.route("http://gia.test/", (route) => route.fulfill({ contentType: "text/html", body: html }));
	await page.goto(`http://gia.test/${hash}`);
};
const withoutInterpolateSize = () => {
	const supports = CSS.supports.bind(CSS);
	CSS.supports = (property, value) => (property === "interpolate-size" ? false : supports(property, value));
};
// As a link has them: browsers encode the umlaut, and leave the broken encoding as it is
const hashes = { "faq-1": "#faq-1", "häufige-fragen": "#häufige-fragen", 2026: "#2026", "100%": "#100%" };

for (const tier of ["full", "mini"]) {
	test.describe(`behaviour of the examples with the ${tier} build`, () => {
		test("ImageHolder has no parallax with prefers-reduced-motion, also when the setting changes", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			await openExample(page, tier, "ImageHolder", `<div style="height:900px"></div>
				<div data-component="ImageHolder" data-options='{"parallaxSpeed":0.3}' style="position:relative;overflow:hidden;width:400px;height:300px">
					<img data-ref="img" width="400" height="300" style="position:absolute;width:100%" src="${svg}"></div>
				<div style="height:3000px"></div>`);
			const offsets = async () => {
				const result = [];
				for (const y of [400, 600, 900, 1100]) {
					await page.evaluate((y) => scrollTo(0, y), y);
					await frames(page, 3);
					result.push(await page.evaluate(() => {
						const img = document.querySelector("img").getBoundingClientRect();
						const holder = document.querySelector("[data-component]").getBoundingClientRect();
						return [img.top - holder.top, img.height].map(Math.round);
					}));
				}
				return result;
			};
			expect(await offsets()).toEqual(Array(4).fill([0, 300]));
			await page.emulateMedia({ reducedMotion: "no-preference" });
			const moving = await offsets();
			expect(new Set(moving.map(([top]) => top)).size).toBe(4);
			expect(moving[0][1]).toBeGreaterThan(300);
			await page.emulateMedia({ reducedMotion: "reduce" });
			expect(await offsets()).toEqual(Array(4).fill([0, 300]));
		});

		test("Reveal shows everything from the start with prefers-reduced-motion, also when the setting changes", async ({ page }) => {
			const inview = () => page.locator("[data-component]").evaluateAll((els) => els.map((el) => el.dataset.isInview));
			const body = [1, 2, 3].map((id) => `<div data-component="Reveal" id="r${id}" style="height:300px;margin-bottom:900px">${id}</div>`).join("");
			await openExample(page, tier, "Reveal", body);
			await expect.poll(inview).toEqual(["true", "false", "false"]);
			await page.emulateMedia({ reducedMotion: "reduce" });
			await expect.poll(inview).toEqual(["true", "true", "true"]);

			await openExample(page, tier, "Reveal", body.replaceAll('data-component="Reveal"', `$& data-options='{"once":false}'`));
			await expect.poll(inview).toEqual(["true", "true", "true"]);
			// Without the setting they follow the viewport again
			await page.emulateMedia({ reducedMotion: "no-preference" });
			await expect.poll(inview).toEqual(["true", "false", "false"]);
			await page.evaluate(() => document.querySelector("#r3").scrollIntoView());
			await expect.poll(inview).toEqual(["false", "false", "true"]);
		});

		test("SplitText leaves the text in one piece with prefers-reduced-motion, also when the setting changes", async ({ page }) => {
			const text = "Some <strong>bold words</strong> in a text that is long enough for two lines";
			const el = page.locator("[data-component]");
			const css = `[data-component]{width:300px;opacity:0}[data-initialized="true"]{opacity:1}.split-word{opacity:0;transform:translateY(20px)}[data-is-inview="true"] .split-word{opacity:1;transform:none}`;
			const open = () => openExample(page, tier, "SplitText", `<div style="height:2000px"></div><p data-component="SplitText" data-options='{"split":["lines","words"],"wrapLines":true}'>${text}</p>`, { css });
			const expectWhole = async () => {
				await expect(el).toHaveAttribute("data-is-inview", "true");
				await expect(el).toHaveCSS("opacity", "1");
				expect(await el.innerHTML()).toBe(text);
				await expect(el).not.toHaveAttribute("aria-label", /./);
			};

			await page.emulateMedia({ reducedMotion: "reduce" });
			await open();
			await expectWhole();

			await page.emulateMedia({ reducedMotion: "no-preference" });
			await open();
			await expect.poll(() => el.locator(".split-line").count()).toBeGreaterThan(1);
			await expect(el).toHaveAttribute("data-is-inview", "false");
			await page.emulateMedia({ reducedMotion: "reduce" });
			await expectWhole();
			// Text that was already read doesn't disappear to be animated
			await page.emulateMedia({ reducedMotion: "no-preference" });
			await frames(page, 5);
			await expectWhole();
		});

		test("SplitText gives screen readers the text in one piece, with its links", async ({ page }) => {
			const texts = {
				p: [`Read our <a href="#t">terms of use</a> first`, ["StaticText: Read our", "link: terms of use", "StaticText: terms of use", "StaticText: first"]],
				h2: ["A <em>quiet</em> heading", ["heading: A quiet heading"]],
				h3: [`Our <a href="#t">new work</a>`, ["StaticText: Our", "link: new work", "StaticText: new work"]],
				h4: ["Own label", ["heading: Label"], `aria-label="Label"`],
			};
			for (const [tag, [html, expected, attributes = ""]] of Object.entries(texts)) {
				for (const split of [["words"], ["words", "chars"], ["lines"]]) {
					await openExample(page, tier, "SplitText", `<${tag} ${attributes} data-component="SplitText" data-options='${JSON.stringify({ split, wrapLines: true })}'>${html}</${tag}>`);
					const el = page.locator("[data-component]");
					const isWhole = () => page.evaluate(() => !document.querySelector(".split-word"));
					await expect.poll(isWhole).toBe(false);
					await frames(page, 3);
					// The name of a heading with a link is made of its content, the way the browser puts it together
					const nodes = (await accessibilityTree(page)).filter((node) => /^(link|StaticText)/.test(node) || (tag !== "h3" && /^heading/.test(node)));
					expect(nodes.map((node) => node.trim())).toEqual(expected);
					// The copies are neither seen nor selected
					expect(await page.evaluate(() => (getSelection().selectAllChildren(document.body), getSelection().toString().replace(/\s+/g, " ").trim()))).toBe(html.replace(/<[^>]+>/g, ""));
					const { height } = await el.boundingBox();
					await page.evaluate(() => gia.destroyInstance(document.querySelector("[data-component]")));
					expect(await el.innerHTML()).toBe(html);
					expect((await el.boundingBox()).height).toBe(height);
					expect(await el.getAttribute("aria-label")).toBe(attributes ? "Label" : null);
				}
			}
		});

		test("Magnetic stays in its place with prefers-reduced-motion, also when the setting changes", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			await openExample(page, tier, "Magnetic", `<div data-component="Magnetic" style="width:200px;height:100px"><button data-ref="element"><span data-ref="text" style="display:inline-block">x</span></button></div>`);
			const offsets = () => page.evaluate(() => [...document.querySelectorAll("[data-ref]")].map((el) => Math.round(new DOMMatrix(el.style.transform).m41 * 10) / 10));
			const hover = async () => {
				await page.mouse.move(400, 400);
				await page.mouse.move(20, 20);
				await page.mouse.move(180, 80, { steps: 4 });
				await frames(page, 10);
			};
			await hover();
			expect(await offsets()).toEqual([0, 0]);

			await page.emulateMedia({ reducedMotion: "no-preference" });
			await hover();
			expect((await offsets())[0]).toBeGreaterThan(5);
			expect((await offsets())[1]).toBeGreaterThan(0);
			// At once, not with the spring, and it doesn't follow the pointer that is still there
			await page.emulateMedia({ reducedMotion: "reduce" });
			await frames(page, 2);
			expect(await offsets()).toEqual([0, 0]);
			await page.mouse.move(100, 50, { steps: 3 });
			await frames(page, 3);
			expect(await offsets()).toEqual([0, 0]);
			await page.emulateMedia({ reducedMotion: "no-preference" });
			await hover();
			expect((await offsets())[0]).toBeGreaterThan(5);
		});

		test("ScrollEffect holds the progress at reducedMotionProgress with prefers-reduced-motion", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			const box = (id, options) => `<div data-component="ScrollEffect" id="${id}" data-options='${JSON.stringify(options)}' style="height:300px"></div>`;
			await openExample(page, tier, "ScrollEffect", `${box("held", { reducedMotionProgress: 0.5 })}${box("free", {})}<div style="height:3000px"></div>`);
			const progress = async (id) => {
				const values = [];
				for (const y of [0, 100, 200]) {
					await page.evaluate((y) => scrollTo(0, y), y);
					await frames(page, 3);
					values.push(await page.evaluate((id) => document.getElementById(id).style.getPropertyValue("--scroll-progress"), id));
				}
				return values;
			};
			expect(await progress("held")).toEqual(["0.5", "0.5", "0.5"]);
			expect(new Set(await progress("free")).size).toBe(3);
			await page.emulateMedia({ reducedMotion: "no-preference" });
			expect(new Set(await progress("held")).size).toBe(3);
			await page.emulateMedia({ reducedMotion: "reduce" });
			expect(await progress("held")).toEqual(["0.5", "0.5", "0.5"]);
		});

		for (const name of ["VideoHolder", "VideoPlayer"]) {
			test(`${name} doesn't start by itself with prefers-reduced-motion, but with its button`, async ({ page }) => {
				const body = `<div data-component="${name}"><video data-ref="video" muted playsinline width="300" height="200"></video><button data-ref="playPauseButton">Play</button></div>
					<div style="height:3000px"></div>`;
				const isPlaying = () => page.evaluate(() => !document.querySelector("video").paused);
				await openExample(page, tier, name, body, { before: fakePlayback });
				await expect.poll(isPlaying).toBe(true);

				await page.emulateMedia({ reducedMotion: "reduce" });
				await openExample(page, tier, name, body, { before: fakePlayback });
				await frames(page, 20);
				expect(await isPlaying()).toBe(false);
				await page.locator("button").first().click();
				await expect.poll(isPlaying).toBe(true);
				// Still stops outside of the viewport
				await page.evaluate(() => scrollTo(0, 2000));
				await expect.poll(isPlaying).toBe(false);
			});
		}

		test("CountUp formats a number that is set as an option", async ({ page }) => {
			const count = (id, options, text = "") => `<div id="${id}" data-component="CountUp" data-options='${JSON.stringify({ duration: 100, ...options })}'>${text}</div>`;
			await openExample(page, tier, "CountUp", [
				count("option", { end: 1234567 }),
				count("string", { end: "1234567.5", decimals: 1 }),
				count("text", {}, "$1,234,567.50+"),
				count("german", { separator: ".", decimal: "," }, "1.234.567,50 €"),
				count("plain", { useGrouping: false }, "2024"),
			].join(""));
			const text = (id) => page.locator(`#${id}`);
			await expect(text("option")).toHaveText("1,234,567");
			await expect(text("string")).toHaveText("1,234,567.5");
			await expect(text("text")).toHaveText("$1,234,567.50+");
			await expect(text("german")).toHaveText("1.234.567,50 €");
			await expect(text("plain")).toHaveText("2024");
		});

		// What CountUp needs of NumberFlow
		const numberFlow = () => {
			customElements.define("number-flow", class extends HTMLElement {
				updates = [];
				update(value) {
					this.updates.push(value);
					this.computedAnimated = this.updates.length > 1;
					const text = new Intl.NumberFormat(this.locales, this.format).format(value);
					// Like the original, it keeps the text to itself
					this.shown = this.numberPrefix + text + this.numberSuffix;
				}
			});
		};
		const rolling = (id, options, text) => `<div id="${id}" data-component="CountUp" data-options='${JSON.stringify({ rolling: true, startOnMount: true, duration: 100, ...options }).replace(/'/g, "&#39;")}'>${text}</div>`;

		test("CountUp hands the number over to NumberFlow and gives the text back", async ({ page }) => {
			await openExample(page, tier, "CountUp", [
				rolling("english", { start: 5 }, "$1,234.50+"),
				rolling("german", { separator: ".", decimal: "," }, "1.234,50 €"),
				rolling("french", { separator: " ", decimal: "," }, "1 234,5"),
				rolling("swiss", { separator: "'", easing: false }, "1'234.5"),
				rolling("plain", { useGrouping: false }, "2024"),
				rolling("unknown", { separator: "_" }, "1,234"),
			].join(""), { before: numberFlow, css: ":root { --ease-out: cubic-bezier(0.1, 0.2, 0.3, 1) }" });
			// Which space and which apostrophe depends on the version of the browser
			const flows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("number-flow")].map((flow) => [flow.parentElement.id, flow])
				.map(([id, { updates, shown, transformTiming }]) => [id, { updates, shown: shown.replace(/\s/g, " ").replace("’", "'"), easing: transformTiming.easing }])));
			const easing = "cubic-bezier(0.1, 0.2, 0.3, 1)";
			expect(flows).toEqual({
				english: { updates: [5, 1234.5], shown: "$1,234.50+", easing },
				german: { updates: [0, 1234.5], shown: "1.234,50 €", easing },
				french: { updates: [0, 1234.5], shown: "1 234,5", easing },
				swiss: { updates: [0, 1234.5], shown: "1'234.5", easing: "linear" },
				plain: { updates: [0, 2024], shown: "2024", easing },
			});
			// No language writes numbers like that, so it counts
			await expect(page.locator("#unknown")).toHaveText("1_234");

			// It ends with the animation of NumberFlow
			await expect(page.locator("#english")).toHaveAttribute("data-is-finished", "false");
			await page.evaluate(() => document.querySelector("#english number-flow").dispatchEvent(new Event("animationsfinish")));
			await expect(page.locator("#english")).toHaveAttribute("data-is-finished", "true");

			await page.evaluate(() => gia.removeComponents(document.body));
			await expect(page.locator("#english")).toHaveText("$1,234.50+");
			await expect(page.locator("#german")).toHaveText("1.234,50 €");
			await expect(page.locator("number-flow")).toHaveCount(0);
		});

		test("CountUp loads NumberFlow only for rolling digits, and counts without it", async ({ page }) => {
			const requests = [];
			await page.route("https://assets.test/**", (route) => (requests.push(route.request().url()), route.abort()));
			const body = (options) => `${rolling("number", options, "1,234")}<script type="module" id="number-flow-js" data-src="https://assets.test/number-flow.js"></script>`;
			await openExample(page, tier, "CountUp", body({ rolling: false }));
			await expect(page.locator("#number")).toHaveText("1,234");
			await page.emulateMedia({ reducedMotion: "reduce" });
			await openExample(page, tier, "CountUp", body({}));
			await expect(page.locator("#number")).toHaveText("1,234");
			expect(requests).toEqual([]);

			await page.emulateMedia({ reducedMotion: "no-preference" });
			await openExample(page, tier, "CountUp", body({}));
			await expect(page.locator("#number")).toHaveText("1,234");
			expect(requests).toEqual(["https://assets.test/number-flow.js"]);
		});

		test("CountUp counts to the same number when it is mounted again in the middle", async ({ page }) => {
			await openExample(page, tier, "CountUp", `<div id="number" data-component="CountUp" data-options='{"startOnMount":true,"duration":2000}'>1,234+</div>`);
			await expect(page.locator("#number")).not.toHaveText("0+");
			await page.evaluate(() => gia.removeComponents(document.body));
			await expect(page.locator("#number")).toHaveText("1,234+");
			expect(await page.evaluate(() => {
				gia.loadComponents();
				return gia.getComponentFromElement(document.querySelector("#number")).options.end;
			})).toBe(1234);
		});

		test("Marquee doesn't follow a link after a drag, but after a click", async ({ page }) => {
			await openExample(page, tier, "Marquee", `
				<div data-component="Marquee" data-options='{"speed":1}' style="overflow:hidden">
					<div data-ref="track" style="display:flex;width:max-content"><div data-ref="content" style="display:flex">
						${Array.from({ length: 6 }, (_, i) => `<a href="#link" style="display:block;width:300px;height:100px" draggable="false">${i}</a>`).join("")}
					</div></div>
				</div>`);
			await page.evaluate(() => {
				window.clicks = 0;
				document.addEventListener("click", (e) => { window.clicks++; e.preventDefault(); });
			});
			await frames(page, 10);
			const clicks = () => page.evaluate(() => window.clicks);
			await page.mouse.move(500, 50);
			await page.mouse.down();
			await page.mouse.move(420, 50, { steps: 8 });
			await page.mouse.up();
			expect(await clicks()).toBe(0);

			// The next one is a click again, even if the hand shakes a little
			await page.mouse.move(500, 50);
			await page.mouse.down();
			await page.mouse.move(502, 50);
			await page.mouse.up();
			expect(await clicks()).toBe(1);
			await page.locator("a").first().focus();
			await page.keyboard.press("Enter");
			expect(await clicks()).toBe(2);
		});

		const tabs = `<div data-component="Tabs">
			<div role="tablist" data-ref="tabList">${[1, 2, 3].map((i) => `<button role="tab" data-ref="tab" id="t${i}" aria-controls="p${i}" aria-selected="${i === 1}">Tab ${i}</button>`).join("")}</div>
			<div>${[1, 2, 3].map((i) => `<div role="tabpanel" data-ref="panel" id="p${i}" ${i > 1 ? "hidden" : ""} style="height:${i * 50}px">Panel ${i}</div>`).join("")}</div></div>`;
		const visiblePanels = () => [...document.querySelectorAll("[role=tabpanel]")].filter((p) => p.offsetParent && getComputedStyle(p).position !== "absolute").map((p) => p.id);

		test("Marquee doesn't multiply its items when it is mounted again, and the keyboard gets to each link once", async ({ page }) => {
			await openExample(page, tier, "Marquee", `<div data-component="Marquee" style="display:flex;overflow:hidden"><div data-ref="track" style="display:flex">
				<a href="#a" id="a">One</a><span>Two <button>Button</button></span><input type="text"></div></div><button id="after">after</button>`);
			const count = () => page.evaluate(() => {
				const track = document.querySelector("[data-ref=track]");
				return { links: track.querySelectorAll("a").length, wrappers: track.children.length };
			});
			await expect.poll(async () => (await count()).wrappers).toBeGreaterThan(2);
			const first = await count();
			expect(first.links).toBe(first.wrappers);
			for (const remount of [
				() => (gia.removeComponents(), gia.loadComponents()),
				// Turbo stores a copy of the page with everything that the components have added
				() => {
					const copy = document.body.cloneNode(true);
					gia.removeComponents();
					document.body.replaceWith(copy);
					gia.loadComponents();
				},
			]) {
				await page.evaluate(remount);
				await page.waitForTimeout(300);
				expect(await count()).toEqual(first);
				expect(await page.evaluate(() => document.querySelectorAll("#a:not([aria-hidden] *)").length)).toBe(1);
			}
			await page.evaluate(() => document.querySelector("#a:not([aria-hidden] *)").focus());
			const focused = [];
			for (let i = 0; i < 3; i++) {
				await page.keyboard.press("Tab");
				focused.push(await page.evaluate(() => document.activeElement.id || document.activeElement.localName));
			}
			expect(focused).toEqual(["button", "input", "after"]);
		});

		test("Tabs shows the panel of the last tab that was clicked, however quickly", async ({ page }) => {
			await openExample(page, tier, "Tabs", tabs);
			await frames(page, 5);
			await page.evaluate(async () => {
				for (const id of ["t2", "t3", "t1", "t3"]) {
					document.getElementById(id).click();
					await new Promise((r) => setTimeout(r, 40));
				}
			});
			await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
			await frames(page, 3);
			expect(await page.evaluate(visiblePanels)).toEqual(["p3"]);
			await expect(page.locator("#t3")).toHaveAttribute("aria-selected", "true");
		});

		test("Tabs switches without an animation with prefers-reduced-motion", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			await openExample(page, tier, "Tabs", tabs);
			await frames(page, 5);
			const result = await page.evaluate(async () => {
				document.getElementById("t2").click();
				for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
				return document.querySelector("#p2").parentElement.getAnimations({ subtree: true }).length;
			});
			expect(result).toBe(0);
			expect(await page.evaluate(visiblePanels)).toEqual(["p2"]);
		});

		test("Tabs shows the tab from the URL, by the ID of the tab or its panel", async ({ page }) => {
			const body = (tab, panel) => tabs.replaceAll("t2", tab).replaceAll("p2", panel);
			for (const [hash, tab, panel] of [["#t2", "t2", "p2"], ["#p2", "t2", "p2"], ["#über-uns", "über-uns", "p2"], ["#über-uns", "t2", "über-uns"], ["#100%", "t2", "p2"]]) {
				await page.unrouteAll();
				await page.goto("about:blank");
				await openUrl(page, tier, "Tabs", body(tab, panel), hash);
				await frames(page, 3);
				await expect(page.locator("[role=tab][aria-selected=true]")).toHaveAttribute("id", hash === "#100%" ? "t1" : tab);
			}
		});

		for (const [name, body, act] of [
			["Tabs", tabs, () => {}],
			["Form", `<div data-component="Form"><form data-ref="form"><button data-ref="submitBtn">Send</button></form><p data-ref="successMessage" hidden>Sent</p></div>`, () => gia.getComponentFromElement(document.querySelector("[data-component]")).setState({ isSuccess: true })],
		]) {
			test(`${name} scrolls smoothly, but at once with prefers-reduced-motion`, async ({ page }) => {
				const space = `<div style="height:2000px"></div>`;
				await page.addInitScript(() => {
					// Positions other than the first and the last one mean that the page was scrolled smoothly
					window.positions = new Set();
					addEventListener("scroll", () => positions.add(scrollY));
				});
				for (const reducedMotion of ["no-preference", "reduce"]) {
					await page.emulateMedia({ reducedMotion });
					await page.unrouteAll();
					await page.goto("about:blank");
					// The browser itself doesn't scroll to an ID on a panel that is hidden
					await openUrl(page, tier, name, space + body + space, name === "Tabs" ? "#p2" : "");
					await page.evaluate(act);
					const target = name === "Tabs" ? "[data-component]" : "[data-ref=successMessage]";
					await expect.poll(() => page.evaluate((t) => { const { top, height } = document.querySelector(t).getBoundingClientRect(); return height > 0 && top >= -1 && top < innerHeight * 0.6; }, target)).toBe(true);
					await frames(page, 10);
					const count = await page.evaluate(() => positions.size);
					if (reducedMotion === "reduce") expect(count).toBe(1);
					else expect(count).toBeGreaterThan(3);
				}
			});
		}

		for (const fallback of [false, true]) {
			test(`Accordion opens the item from the URL and scrolls to it${fallback ? " without interpolate-size" : ""}`, async ({ page }) => {
				await page.emulateMedia({ reducedMotion: "reduce" }); // Scrolls at once
				if (fallback) await page.addInitScript(withoutInterpolateSize);
				// Only what the component uses of Swup
				await page.addInitScript(() => {
					const handlers = new Set();
					window.swup = { hooks: { on: (name, handler) => handlers.add(handler), off: (name, handler) => handlers.delete(handler) } };
					window.visit = (hash) => (history.pushState(null, "", hash), handlers.forEach((handler) => handler()));
				});
				const space = `<div style="height:1500px"></div>`;
				const items = Object.keys(hashes).map((id) => `<details id="${id}" data-component="Accordion" data-options='{"closeOthers":true}'><summary>${id}</summary><div class="content" style="height:200px"></div></details>`);
				const body = `${space}<section>${items.join("")}</section>${space}`;
				const open = () => page.evaluate(() => [...document.querySelectorAll("details[open]")].map((el) => [el.id, Math.round(el.getBoundingClientRect().top)]));

				for (const [id, hash] of Object.entries(hashes)) {
					await page.unrouteAll();
					await page.goto("about:blank");
					await openUrl(page, tier, "Accordion", body, hash);
					await expect.poll(open).toEqual([[id, 0]]);
				}
				// The same after a page change with Swup, which keeps the document
				await page.unrouteAll();
				await page.goto("about:blank");
				await openUrl(page, tier, "Accordion", body);
				await frames(page, 3);
				expect(await open()).toEqual([]);
				for (const [id, hash] of Object.entries(hashes)) {
					await page.evaluate((hash) => visit(hash), hash);
					await expect.poll(open).toEqual([[id, 0]]);
				}
			});
		}

		for (const [name, body, isOpen] of [
			["Modal", (id) => `<button data-modal-target="${id}">open</button><dialog data-component="Modal" id="${id}">text</dialog>`, () => document.querySelector("dialog").open],
			["BottomSheet", (id) => `<button data-bottom-sheet-target="${id}">open</button><div data-component="BottomSheet" id="${id}"><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1">text</div></div>`, () => document.querySelector("[data-component]").dataset.isOpen === "true"],
		]) {
			test(`${name} opens from the URL, and keeps the URL and the back button in step`, async ({ page }) => {
				const state = () => page.evaluate((isOpen) => [eval(isOpen)(), decodeURI(location.hash)], `(${isOpen})`);
				for (const id of ["contact", "über-uns"]) {
					await page.unrouteAll();
					await page.goto("about:blank");
					await openUrl(page, tier, name, body(id), `#${id}`);
					await expect.poll(state).toEqual([true, `#${id}`]);
					await page.keyboard.press("Escape");
					await expect.poll(state).toEqual([false, ""]);

					await page.click("button");
					await expect.poll(state).toEqual([true, `#${id}`]);
					await page.keyboard.press("Escape");
					await expect.poll(state).toEqual([false, ""]);

					await page.click("button");
					await expect.poll(state).toEqual([true, `#${id}`]);
					await page.evaluate(() => history.back());
					await expect.poll(state).toEqual([false, ""]);
					await frames(page, 5); // Nobody is quicker than that
					await page.evaluate(() => history.forward());
					await expect.poll(state).toEqual([true, `#${id}`]);
				}
			});
		}

		const sheet = (attributes = "", content = "<p>Text</p>") => `<button id="open" data-bottom-sheet-target="sheet">open</button>
			<div class="bottom-sheet" data-component="BottomSheet" id="sheet" data-options='{"trapBackButton":false}' ${attributes}>
				<div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1" style="height:400px">${content}</div></div>`;
		const sheetCss = compile(path.join(__dirname, "../examples/BottomSheet.scss")).css;

		const modal = `<dialog data-component="Modal" id="modal"><button data-ref="closeButton">close</button></dialog>`;
		const openModal = `<button data-modal-target="modal">modal</button>`;
		for (const [name, trigger, body] of [
			["BottomSheet", "data-bottom-sheet-target", `<div data-component="BottomSheet" id="lower"><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1">${openModal}</div></div>`],
			["OffCanvasMenu", "data-offcanvas-target", `<nav data-component="OffCanvasMenu" id="lower">${openModal}</nav>`],
		]) {
			test(`Modal on top of ${name} closes on its own, and the page stays locked`, async ({ page }) => {
				await page.addInitScript(() => (window.lenis = { stop: () => (lenis.isStopped = true), start: () => (lenis.isStopped = false), isStopped: false }));
				await openUrl(page, tier, [name, "Modal"], `<button ${trigger}="lower">open</button>${body}${modal}`);
				const state = () => page.evaluate(() => {
					const { isOpen } = gia.getComponentFromElement(document.querySelector("#lower")).state;
					return { lower: isOpen, modal: document.querySelector("dialog").open, isStopped: lenis.isStopped, overflow: document.body.style.overflow };
				});
				// The menu only stops Lenis
				const overflow = name === "BottomSheet" ? "hidden" : "";
				await page.click(`[${trigger}]`);
				await expect.poll(state).toEqual({ lower: true, modal: false, isStopped: true, overflow });
				for (const close of [() => page.click("[data-ref=closeButton]"), () => page.keyboard.press("Escape")]) {
					await page.click("[data-modal-target]");
					await expect.poll(state).toEqual({ lower: true, modal: true, isStopped: true, overflow: "hidden" });
					await frames(page, 3);
					await close();
					await expect.poll(async () => (await state()).modal).toBe(false);
					await page.waitForTimeout(100); // Also after the history entry of the modal is gone
					expect(await state()).toEqual({ lower: true, modal: false, isStopped: true, overflow: "hidden" });
				}
				await page.keyboard.press("Escape");
				await expect.poll(state).toEqual({ lower: false, modal: false, isStopped: false, overflow: "" });
				await expect.poll(() => page.evaluate(() => location.hash + JSON.stringify(history.state))).toBe("null");
			});
		}

		test("overlays unlock the page in any order, also when one is destroyed", async ({ page }) => {
			await page.addInitScript(() => (window.lenis = { stop: () => (lenis.isStopped = true), start: () => (lenis.isStopped = false), isStopped: false }));
			const lower = `<div data-component="BottomSheet" id="lower" data-options='{"trapBackButton":false}'><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1">x</div></div>`;
			const upper = modal.replace("dialog ", `dialog data-options='{"trapBackButton":false}' `);
			const isLocked = () => page.evaluate(() => [lenis.isStopped, document.body.style.overflow]);
			for (const [first, second] of [["close", "close"], ["destroy", "close"], ["close", "destroy"], ["destroy", "destroy"]]) {
				await page.unrouteAll();
				await page.goto("about:blank");
				await openUrl(page, tier, ["BottomSheet", "Modal"], lower + upper);
				const act = (id, action) => page.evaluate(([id, action]) => {
					const element = document.getElementById(id);
					if (action === "destroy") gia.destroyInstance(element);
					else gia.getComponentFromElement(element).setState({ isOpen: action === "open" });
				}, [id, action]);
				for (const id of ["lower", "modal"]) await act(id, "open"), await frames(page, 3);
				expect(await isLocked()).toEqual([true, "hidden"]);
				await act("lower", first);
				await frames(page, 3);
				expect(await isLocked()).toEqual([true, "hidden"]);
				await act("modal", second);
				await frames(page, 3);
				expect(await isLocked()).toEqual([false, ""]);
			}
		});

		test("BottomSheet on top of another one leaves the page behind both blocked", async ({ page }) => {
			// Otherwise the ID in the URL opens the lower one again
			const sheetWith = (id, content) => `<div data-component="BottomSheet" id="${id}" data-options='{"trapBackButton":false}'><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1">${content}</div></div>`;
			await openUrl(page, tier, "BottomSheet", `<main data-bottom-sheet-wrapper><button data-bottom-sheet-target="a">a</button></main>${sheetWith("a", `<button data-bottom-sheet-target="b">b</button>`)}${sheetWith("b", "text")}`);
			const state = () => page.evaluate(() => [...document.querySelectorAll("#a, #b")].map((el) => el.dataset.isOpen === "true").concat(document.querySelector("main").inert));
			await page.click("[data-bottom-sheet-target=a]");
			await expect.poll(state).toEqual([true, false, true]);
			await page.click("[data-bottom-sheet-target=b]");
			await expect.poll(state).toEqual([true, true, true]);
			await frames(page, 3);
			await page.keyboard.press("Escape");
			await expect.poll(state).toEqual([true, false, true]);
			await page.waitForTimeout(100);
			expect(await state()).toEqual([true, false, true]);
			await page.keyboard.press("Escape");
			await expect.poll(state).toEqual([false, false, false]);
		});

		test("LightboxGallery loads PhotoSwipe once a visitor gets to it, and opens what was clicked before", async ({ page }) => {
			const files = ["photoswipe.js", "photoswipe-lightbox.js", "photoswipe.css"];
			let requested, respond;
			await page.route("http://cdn.test/*", async (route) => {
				const file = route.request().url().split("/").pop();
				requested.push(file);
				if (!(await respond)) return route.abort();
				const body = {
					"photoswipe.js": "window.PhotoSwipe = class {};",
					"photoswipe-lightbox.js": `window.opened = [];
						window.PhotoSwipeLightbox = class { addFilter() {} on() {} init() {} destroy() {} loadAndOpen(index, { gallery }, point) { opened.push([index, gallery.id, point && { ...point }]); } };`,
					"photoswipe.css": "",
				}[file];
				return route.fulfill({ body, contentType: file.endsWith("css") ? "text/css" : "text/javascript" });
			});
			const link = (id) => `<a href="#image-${id}" id="${id}" data-lightbox style="display:inline-block;width:100px;height:100px"><span>${id}</span></a>`;
			const open = async () => {
				requested = [];
				await page.unroute("http://gia.test/");
				await page.goto("about:blank");
				await openUrl(page, tier, "LightboxGallery", `<div data-component="LightboxGallery" id="gallery" style="margin-top:100px">${["a", "b", "c"].map(link).join("")}</div>
					<script id="photoswipe-js" data-src="http://cdn.test/photoswipe.js"></script><script id="photoswipe-lightbox-js" data-src="http://cdn.test/photoswipe-lightbox.js"></script><link id="photoswipe-css" data-href="http://cdn.test/photoswipe.css" rel="stylesheet">`);
				await frames(page, 5);
				expect(requested).toEqual([]);
			};
			const gallery = page.locator("#gallery");
			const state = () => page.evaluate(() => ({ opened: window.opened ?? [], hash: location.hash }));

			respond = true;
			for (const reach of [() => page.hover("#a"), () => page.focus("#a")]) {
				await open();
				await reach();
				await expect.poll(() => requested.toSorted()).toEqual(files.toSorted());
				await page.waitForFunction(() => window.opened);
				expect(await state()).toEqual({ opened: [], hash: "" });
			}

			// The first click comes long before the library, and then another one
			let load;
			respond = new Promise((resolve) => (load = resolve));
			await open();
			await page.click("#a span");
			await expect(gallery).toHaveAttribute("data-is-loading", "true");
			const { x, y } = await page.locator("#c").boundingBox();
			await page.mouse.click(x + 5, y + 7);
			expect(await state()).toEqual({ opened: [], hash: "" });
			load(true);
			await expect.poll(state).toEqual({ opened: [[2, "gallery", { x: x + 5, y: y + 7 }]], hash: "" });
			await expect(gallery).toHaveAttribute("data-is-loading", "false");
			expect(requested).toHaveLength(3);

			// The keyboard has no position
			respond = true;
			await open();
			await page.focus("#b");
			await page.evaluate(() => document.querySelector("#b").click());
			await expect.poll(state).toEqual({ opened: [[1, "gallery", null]], hash: "" });

			// Without the library they are links, and with a key pressed the browser decides
			respond = false;
			await open();
			await page.click("#b");
			await expect.poll(state).toEqual({ opened: [], hash: "#image-b" });
			await page.click("#c");
			expect((await state()).hash).toBe("#image-c");
			await open();
			expect(await page.evaluate(() => document.querySelector("#a").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true })))).toBe(true);
			await expect(gallery).not.toHaveAttribute("data-is-loading", "true");

			// Destroyed while it is loading
			respond = new Promise((resolve) => (load = resolve));
			await open();
			await page.click("#a");
			await page.evaluate(() => gia.destroyInstance(document.querySelector("#gallery")));
			const errors = [];
			page.on("pageerror", (error) => errors.push(error.message));
			page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
			load(true);
			await page.waitForFunction(() => window.opened);
			await frames(page, 3);
			expect(await state()).toEqual({ opened: [], hash: "" });
			expect(errors).toEqual([]);
		});

		test("LightboxGallery in a BottomSheet leaves the sheet open and Lenis stopped", async ({ page }) => {
			await page.addInitScript(() => {
				window.lenis = { stop: () => (lenis.isStopped = true), start: () => (lenis.isStopped = false), isStopped: false };
				// Only the events that the component uses
				const handlers = {};
				window.lightbox = (type) => handlers[type].forEach((handler) => handler());
				window.PhotoSwipe = class {};
				window.PhotoSwipeLightbox = class { addFilter() {} init() {} destroy() {} loadAndOpen() {} on(type, handler) { (handlers[type] ||= []).push(handler); } };
			});
			await openUrl(page, tier, ["BottomSheet", "LightboxGallery"], `<button data-bottom-sheet-target="sheet">open</button>
				<div data-component="BottomSheet" id="sheet"><div data-ref="overlay"></div><div data-ref="drawer" tabindex="-1"><div data-component="LightboxGallery" id="gallery"></div></div></div><link id="photoswipe-css" rel="stylesheet" href="data:text/css,">`);
			await page.evaluate(() => gia.getComponentFromElement(document.querySelector("#gallery")).load());
			const state = () => page.evaluate(() => [document.querySelector("#sheet").dataset.isOpen, lenis.isStopped, document.body.style.overflow]);
			await page.click("button");
			await expect.poll(state).toEqual(["true", true, "hidden"]);
			await page.evaluate(() => lightbox("beforeOpen"));
			// PhotoSwipe closes itself with Escape
			await page.keyboard.press("Escape");
			await page.evaluate(() => lightbox("close"));
			await page.waitForTimeout(100);
			expect(await state()).toEqual(["true", true, "hidden"]);
			await page.keyboard.press("Escape");
			await expect.poll(state).toEqual(["false", false, ""]);
		});

		test("BottomSheet can only be reached by the keyboard and by screen readers while it is open", async ({ page }) => {
			const attributes = `role="dialog" aria-label="Team"`;
			const body = `${sheet(attributes, `<a href="#a" id="link">link</a>`)}<button id="after">after</button>`;
			const expectOutOfReach = async () => {
				await page.focus("#open");
				await page.keyboard.press("Tab");
				await expect(page.locator("#after")).toBeFocused();
				expect((await accessibilityTree(page)).filter((node) => /^(dialog|link)/.test(node))).toEqual([]);
			};
			// Before any script has loaded, with other styles that only move it, and with both
			await page.setContent(`<style>${sheetCss}</style>${body}`);
			await expectOutOfReach();
			for (const css of ["[data-component] { position: fixed; top: 100% }", sheetCss]) {
				await openExample(page, tier, "BottomSheet", body, { css });
				await expectOutOfReach();
			}
			await page.click("#open");
			await expect(page.locator("[data-ref=drawer]")).toBeFocused();
			expect(await accessibilityTree(page)).toEqual(expect.arrayContaining(["dialog: Team", "link: link"]));
			await page.keyboard.press("Tab");
			await expect(page.locator("#link")).toBeFocused();
			// It is out of reach at once, not only after its animation
			await page.keyboard.press("Escape");
			await expect(page.locator("#open")).toBeFocused();
			await page.keyboard.press("Tab");
			await expect(page.locator("#after")).toBeFocused();
			await expect(page.locator("[data-ref=drawer]")).toBeHidden();
		});

		test("BottomSheet isn't dragged by a tap that is shorter than a frame, or by the right button", async ({ page }) => {
			await openExample(page, tier, "BottomSheet", sheet(), { css: sheetCss });
			const el = page.locator("#sheet");
			await page.click("#open");
			await expect(el).toHaveAttribute("data-is-open", "true");
			await expect.poll(() => page.evaluate(() => document.querySelector("[data-ref=drawer]").getBoundingClientRect().top)).toBe(200);
			await page.mouse.move(500, 250);
			for (const button of ["left", "right"]) {
				// In one frame: Playwright waits for the browser after each input
				await page.evaluate((button) => {
					const drawer = document.querySelector("[data-ref=drawer]");
					drawer.setPointerCapture = drawer.releasePointerCapture = () => {};
					const init = { clientX: 500, clientY: 250, pointerId: 1, button: button === "left" ? 0 : 2, bubbles: true };
					drawer.dispatchEvent(new PointerEvent("pointerdown", init));
					// The right button opens the context menu, and that is the last the page hears of it
					if (button === "left") drawer.dispatchEvent(new PointerEvent("pointerup", init));
				}, button);
				await page.mouse.move(500, 450, { steps: 5 });
				await frames(page, 3);
				await expect(el).not.toHaveAttribute("data-is-dragging", "true");
				await expect(page.locator("[data-ref=drawer]")).toHaveCSS("transform", "none");
			}
			// Dragging still works afterwards
			await page.evaluate(() => { for (const method of ["setPointerCapture", "releasePointerCapture"]) delete document.querySelector("[data-ref=drawer]")[method]; });
			await page.mouse.move(500, 250);
			await page.mouse.down();
			await frames(page, 2);
			await page.mouse.move(500, 300, { steps: 3 });
			await expect(el).toHaveAttribute("data-is-dragging", "true");
			await page.mouse.move(500, 500, { steps: 3 });
			await page.mouse.up();
			await expect(el).toHaveAttribute("data-is-open", "false");
		});

		test("Slider disables its buttons at both ends without loop", async ({ page }) => {
			await openExample(page, tier, "Slider", `<div data-component="Slider" data-options='{"loop":false,"wheelGestures":false}'><div data-ref="viewport"><div data-ref="container"><div data-ref="slide">1</div><div data-ref="slide">2</div><div data-ref="slide">3</div></div></div><button data-ref="prevBtn">prev</button><button data-ref="nextBtn">next</button></div>`, {
				before: () => {
					// Embla itself is loaded from a server, so this is only what the buttons need
					window.EmblaCarousel = () => {
						let index = 0;
						let onSelect;
						const go = (step) => ((index += step), onSelect());
						return {
							on: (name, handler) => name === "select" && (onSelect = handler),
							canScrollPrev: () => index > 0,
							canScrollNext: () => index < 2,
							scrollPrev: () => go(-1),
							scrollNext: () => go(1),
							slideNodes: () => [],
							destroy() {},
						};
					};
				},
			});
			const [prev, next] = [page.locator("[data-ref=prevBtn]"), page.locator("[data-ref=nextBtn]")];
			await expect(prev).toBeDisabled();
			await expect(next).toBeEnabled();
			await next.click();
			await expect(prev).toBeEnabled();
			await expect(next).toBeEnabled();
			await next.click();
			await expect(prev).toBeEnabled();
			await expect(next).toBeDisabled();
			await prev.click();
			await expect(next).toBeEnabled();
		});

		test("Slider moves without an animation with prefers-reduced-motion", async ({ page }) => {
			const css = compile(path.join(__dirname, "../examples/Slider.scss")).css;
			await openExample(page, tier, "Slider", `<div class="slider-wrapper" data-component="Slider" data-options='{"wheelGestures":false}'><div data-ref="viewport"><div data-ref="container"><div class="embla__slide" data-ref="slide" style="--slide-parallax-x:10%;--card-slide-visibility:0"><figure><img src="${svg}"></figure></div></div></div></div>`, {
				css,
				before: () => {
					window.EmblaCarousel = (viewport, options) => ((window.emblaOptions = options), { on() {}, canScrollPrev: () => true, canScrollNext: () => true, destroy() {} });
				},
			});
			// Embla itself watches the media query
			expect(await page.evaluate(() => emblaOptions.breakpoints)).toEqual({ "(prefers-reduced-motion: reduce)": { duration: 0 } });
			const styles = () => page.evaluate(() => [getComputedStyle(document.querySelector("figure")).scale, getComputedStyle(document.querySelector("img")).transform]);
			expect(await styles()).toEqual(["0.9", expect.stringMatching(/^matrix/)]);
			await page.emulateMedia({ reducedMotion: "reduce" });
			expect(await styles()).toEqual(["none", "none"]);
		});

		test("Toaster removes toasts that were added while it is expanded", async ({ page }) => {
			await openExample(page, tier, "Toaster", `<div data-component="Toaster" data-options='{"duration":150}' style="position:fixed;bottom:0;right:0;width:300px;min-height:60px"></div>`);
			const toaster = page.locator("[data-component]");
			await page.mouse.move(850, 580);
			await page.evaluate(() => { for (const title of ["a", "b"]) gia.eventbus.emit("toast", { title }); });
			await frames(page, 5);
			await expect(toaster.locator(".gia-toast")).toHaveCount(2);
			// Not while it is hovered
			await page.waitForTimeout(400);
			await expect(toaster.locator(".gia-toast")).toHaveCount(2);
			await page.mouse.move(100, 100);
			await expect(toaster.locator(".gia-toast")).toHaveCount(0);
		});

		test("ThemeToggle keeps all toggles of a page in sync", async ({ page }) => {
			await page.emulateMedia({ colorScheme: "light" });
			await openExample(page, tier, "ThemeToggle", `<button data-component="ThemeToggle" id="a"></button><button data-component="ThemeToggle" id="b"></button>`);
			const theme = () => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
			await expect.poll(theme).toBe("light");
			await page.evaluate(() => document.querySelector("#a").click());
			await expect.poll(theme).toBe("dark");
			// Changes back with the first click, not with the second
			await page.evaluate(() => document.querySelector("#b").click());
			await expect.poll(theme).toBe("light");
		});

		test("ClipboardCopy gives the button its content back", async ({ page }) => {
			await openExample(page, tier, "ClipboardCopy", `<button data-component="ClipboardCopy" data-copy-text="x" aria-label="Copy link" data-options='{"successDuration":100}'><svg></svg><span data-ref="buttonText">Copy</span></button>`);
			await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }); });
			const button = page.locator("button");
			await frames(page, 3);
			await expect(button).toHaveAttribute("aria-label", "Copy link");
			await button.click();
			await expect(button).toHaveText("Copied!");
			await expect(button).toHaveText("Copy");
			await expect(button).toHaveAttribute("aria-label", "Copy link");
			await expect(button.locator("svg")).toHaveCount(1);
		});

		test("ClipboardCopy without a buttonText keeps icons and other elements", async ({ page }) => {
			const content = `<svg class="icon"></svg> <b>Copy</b> link`;
			for (const [name, html] of [["the element", content], ["the buttonText", `<i>x</i><span data-ref="buttonText">${content}</span>`]]) {
				await openExample(page, tier, "ClipboardCopy", `<button data-component="ClipboardCopy" data-copy-text="x" data-options='{"successDuration":100}'>${html}</button>`);
				await page.evaluate(() => {
					Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } });
					window.icon = document.querySelector(".icon");
				});
				const button = page.locator("button");
				for (let i = 0; i < 2; i++) {
					await button.click();
					await expect(button).toHaveText(/Copied!$/);
					await expect.poll(() => button.innerHTML(), name).toBe(html);
				}
				expect(await page.evaluate(() => window.icon.isConnected)).toBe(true);
				// Fails while the last success is still shown, and is destroyed after the next one
				await page.evaluate(() => (gia.getComponentFromElement(document.querySelector("button")).options.successDuration = 60000));
				for (const [status, text] of [["copied", /Copied!$/], ["error", /Copy link$/], ["copied", /Copied!$/]]) {
					await page.evaluate((status) => gia.getComponentFromElement(document.querySelector("button")).setState({ status }), status);
					await expect(button).toHaveText(text);
				}
				await page.evaluate(() => gia.destroyInstance(document.querySelector("button")));
				expect(await button.innerHTML()).toBe(html);
				await expect(button).not.toHaveAttribute("aria-label", /./);
			}
		});

		const tooltips = `<div style="padding:100px">
			<button data-component="TooltipNative" data-tooltip-group="g" data-tooltip="Short" id="a">a</button>
			<button data-component="TooltipNative" data-tooltip-group="g" data-tooltip="A much longer text for this one" id="b">b</button></div>`;
		const popover = ".gia-tooltip-native-popover";
		const send = (page, id, type) => page.evaluate(([id, type]) => document.getElementById(id).dispatchEvent(new MouseEvent(type)), [id, type]);

		test("TooltipNative grows from the size of the last tooltip to the next one", async ({ page }) => {
			await openExample(page, tier, "TooltipNative", tooltips, { css: `${popover} { margin: 0; inset: auto; transition: width 0.4s linear, height 0.4s linear }` });
			await send(page, "a", "mouseenter");
			await expect(page.locator(popover)).toBeVisible();
			const widths = await page.evaluate(async (selector) => {
				const popup = document.querySelector(selector);
				const widths = [popup.offsetWidth];
				document.getElementById("a").dispatchEvent(new MouseEvent("mouseleave"));
				document.getElementById("b").dispatchEvent(new MouseEvent("mouseenter"));
				for (const end = performance.now() + 900; performance.now() < end; ) {
					await new Promise((r) => requestAnimationFrame(r));
					widths.push(popup.offsetWidth);
				}
				return widths;
			}, popover);
			expect(widths.at(-1)).toBeGreaterThan(widths[0] + 50);
			for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThanOrEqual(widths[i - 1]);
		});

		test("TooltipNative stays open when the pointer comes back, and closes with its trigger", async ({ page }) => {
			await openExample(page, tier, "TooltipNative", tooltips);
			await send(page, "a", "mouseenter");
			await expect(page.locator(popover)).toBeVisible();
			// Leaving with the pointer and the focus starts the delay twice
			for (const type of ["blur", "mouseleave", "mouseenter"]) await send(page, "a", type);
			await page.waitForTimeout(250);
			await expect(page.locator(popover)).toBeVisible();
			await page.evaluate(() => gia.destroyInstance(document.getElementById("a")));
			await expect(page.locator(popover)).toBeHidden();
			await page.evaluate(() => gia.destroyInstance(document.getElementById("b")));
			await expect(page.locator(popover)).toHaveCount(0);
		});

		test("TooltipNative looks the same in browsers without popovers and anchor positioning, and loads nothing", async ({ browser }) => {
			const css = compile(path.join(__dirname, "../examples/TooltipNative.scss")).css;
			const button = (id, position, style, group = id) => `<button data-component="TooltipNative" id="${id}" data-tooltip-group="${group}" data-tooltip="Tooltip of ${id}" data-position="${position}" style="position:absolute;width:80px;height:40px;${style}">${id}</button>`;
			const body = ["top", "bottom", "left", "right"].map((position, i) => button(position, position, `left:${200 + i * 150}px;top:200px`)).join("")
				+ button("first", "top", "left:200px;top:400px", "g") + button("second", "bottom", "left:600px;top:450px", "g")
				+ button("edge-top", "top", "left:400px;top:0") + button("edge-left", "left", "left:0;top:300px")
				+ `<div style="height:3000px"></div>`;
			const results = [];
			for (const older of [[], [withoutAnchors], [withoutPopover], [withoutAnchors, withoutPopover]]) {
				const page = await browser.newPage();
				const requests = [];
				page.on("request", (request) => requests.push(request.url()));
				await openExample(page, tier, "TooltipNative", body, { css, before: `(${older.map((change) => `(${change})()`).join(",") || 0})` });
				const popup = (text) => page.locator(popover, { hasText: text });
				const box = async (text) => {
					// Until it has arrived
					await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === "running"));
					return Object.values(await popup(text).boundingBox()).map(Math.round);
				};
				const result = {};
				// Only the places matter first
				const quick = await page.addStyleTag({ content: `${popover} { transition-duration: 0.01s !important }` });
				for (const id of ["top", "bottom", "left", "right", "edge-top", "edge-left", "first", "second", "top"]) {
					await page.hover(`#${id}`);
					await expect(popup(`Tooltip of ${id}`)).toHaveCSS("opacity", "1");
					(result[id] ||= []).push(await box(`Tooltip of ${id}`));
				}
				// It fades in where it belongs, and doesn't glide there from the last place
				await page.mouse.move(900, 580);
				await expect(popup("second")).toBeHidden();
				await quick.evaluate((style) => style.remove());
				const start = await page.evaluate(async () => {
					const popup = document.querySelector("#gia-tooltip-native-g");
					document.querySelector("#first").dispatchEvent(new MouseEvent("mouseenter"));
					await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
					return { left: Math.round(popup.getBoundingClientRect().left), isFading: getComputedStyle(popup).opacity < 1 };
				});
				expect(start).toEqual({ left: result.first[0][0], isFading: true });
				// Never seen away from its element
				if (older.includes(withoutAnchors)) {
					await page.mouse.wheel(0, 300);
					await expect(popup("first")).toBeHidden();
				}
				await page.evaluate(() => document.querySelectorAll("button").forEach((el) => gia.destroyInstance(el)));
				await expect(page.locator(popover)).toHaveCount(0);
				expect(requests).toEqual([]);
				results.push(result);
				await page.close();
			}
			const [native, ...others] = results;
			const [x, y, width, height] = native.top[0];
			expect([x + width / 2, y + height]).toEqual([240, 192]); // centered, 8px above
			for (const other of others) expect(other).toEqual(native);
		});

		test("TooltipNative points to its element, also when it is on the opposite side for lack of room", async ({ browser }) => {
			const css = `${compile(path.join(__dirname, "../examples/TooltipNative.scss")).css} ${popover} { transition-duration: 0.01s !important }`;
			// In the middle there is room on all sides, at the edge that it prefers there is none
			const edges = { top: "left:400px;top:0", bottom: "left:400px;top:560px", left: "left:0;top:300px", right: "left:920px;top:300px" };
			const button = (position, name, style) => `<button data-component="TooltipNative" id="${name}-${position}" data-tooltip="Tooltip" data-position="${position}" style="position:fixed;width:80px;height:40px;${style}">x</button>`;
			const positions = Object.keys(edges);
			const body = positions.map((position, i) => button(position, "middle", `left:${200 + i * 150}px;top:200px`) + button(position, "edge", edges[position])).join("");
			const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" };
			for (const older of [[], [withoutAnchors], [withoutAnchors, withoutPopover]]) {
				const page = await browser.newPage();
				await openExample(page, tier, "TooltipNative", body, { css, before: `(${older.map((change) => `(${change})()`).join(",") || 0})` });
				for (const position of positions) {
					for (const name of ["middle", "edge"]) {
						await page.hover(`#${name}-${position}`);
						await page.waitForTimeout(60);
						const result = await page.evaluate((id) => {
							const popup = document.getElementById(`gia-tooltip-native-${gia.getComponentFromElement(document.getElementById(id)).group}`);
							const { left, top, right, bottom } = popup.getBoundingClientRect();
							const trigger = document.getElementById(id).getBoundingClientRect();
							const x = (left + right) / 2;
							const y = (top + bottom) / 2;
							// 3px outside of each edge, where only an arrow can be. What is cut off isn't hit.
							const points = { top: [x, top - 3], bottom: [x, bottom + 3], left: [left - 3, y], right: [right + 3, y] };
							return {
								side: bottom <= trigger.top ? "top" : top >= trigger.bottom ? "bottom" : right <= trigger.left ? "left" : "right",
								arrows: Object.keys(points).filter((edge) => popup.contains(document.elementFromPoint(...points[edge]))),
							};
						}, `${name}-${position}`);
						const side = name === "middle" ? position : opposite[position];
						expect(result, `${name}-${position}`).toEqual({ side, arrows: [opposite[side]] });
					}
				}
				await page.close();
			}
		});

		test("TooltipNative leaves nothing of the arrow on the side that is cut off", async ({ browser }) => {
			const css = `${compile(path.join(__dirname, "../examples/TooltipNative.scss")).css} body { background: #fff } ${popover} { background: #000; transition: none !important }`;
			for (const deviceScaleFactor of [1, 2]) {
				const page = await browser.newPage({ deviceScaleFactor });
				await openExample(page, tier, "TooltipNative", `<button data-component="TooltipNative" id="a" data-tooltip="Tooltip" style="position:fixed;left:300px;height:40px;opacity:0"></button>`, { css });
				// With room above and without, and with edges between two pixels
				for (const [top, isAbove] of [[300, true], [300.5, true], [0, false], [0.5, false]]) {
					await page.evaluate((top) => {
						const el = document.querySelector("#a");
						el.style.top = `${top}px`;
						document.querySelector(".gia-tooltip-native-popover").style.paddingTop = `${7 + (top % 1)}px`;
						el.dispatchEvent(new MouseEvent("mouseenter"));
					}, top);
					await frames(page, 2);
					const { x, y, width, height } = await page.locator(popover).boundingBox();
					expect(y < top).toBe(isAbove);
					// The far edge looks the same where the second arrow is and next to it
					const edge = Math.floor(isAbove ? y : y + height);
					const shot = (left) => page.screenshot({ clip: { x: Math.round(left), y: edge - 4, width: 2, height: 8 }, animations: "allow" });
					expect((await shot(x + width / 2 - 1)).equals(await shot(x + width / 2 - 14)), `${top}px at ${deviceScaleFactor}x`).toBe(true);
					await page.evaluate(() => document.querySelector("#a").dispatchEvent(new MouseEvent("mouseleave")));
					await expect(page.locator(popover)).toBeHidden();
				}
				await page.close();
			}
		});

		test("TooltipNative turns its arrow around when the page is scrolled", async ({ page }) => {
			const css = compile(path.join(__dirname, "../examples/TooltipNative.scss")).css;
			await openExample(page, tier, "TooltipNative", `<button data-component="TooltipNative" id="a" data-tooltip="Tooltip" style="position:absolute;left:300px;top:300px;height:40px">x</button><div style="height:3000px"></div>`, { css });
			await page.focus("#a");
			// Where the tooltip is, and whether there is an arrow above and below it
			const state = () => page.evaluate((selector) => {
				const popup = document.querySelector(selector);
				const { left, right, top, bottom } = popup.getBoundingClientRect();
				const hasArrow = (y) => popup.contains(document.elementFromPoint((left + right) / 2, y));
				return { isAbove: bottom <= document.querySelector("#a").getBoundingClientRect().top, above: hasArrow(top - 3), below: hasArrow(bottom + 3) };
			}, popover);
			await expect.poll(state).toEqual({ isAbove: true, above: false, below: true });
			await page.evaluate(() => scrollTo(0, 290));
			await expect.poll(state).toEqual({ isAbove: false, above: true, below: false });
			// The browser leaves it on the side where it had room the last time, or puts it back
			await page.evaluate(() => scrollTo(0, 0));
			await page.waitForTimeout(500);
			const { isAbove, above, below } = await state();
			expect([above, below]).toEqual([!isAbove, isAbove]);
		});

		test("Tooltip stays open when the pointer comes back", async ({ page }) => {
			await openExample(page, tier, "Tooltip", `<button data-component="Tooltip" data-tooltip="Tip">x</button>`, {
				before: () => {
					window.FloatingUIDOM = {
						computePosition: async () => ({ x: 10, y: 10, placement: "top", middlewareData: {} }),
						autoUpdate: (trigger, popup, update) => (update(), () => {}),
					};
					window.FloatingUICore = { flip() {}, shift() {}, offset() {}, arrow() {} };
				},
			});
			const send = (type) => page.evaluate((type) => document.querySelector("button").dispatchEvent(new MouseEvent(type)), type);
			const popup = page.locator(".gia-tooltip-popover");
			await page.waitForFunction(() => gia.getComponentFromElement(document.querySelector("button"))?.isMounted);
			await send("mouseenter");
			await expect(popup).toBeVisible();
			for (const type of ["blur", "mouseleave", "mouseenter"]) await send(type);
			await page.waitForTimeout(250);
			await expect(popup).toBeVisible();
			await send("mouseleave");
			await expect(popup).toBeHidden();
		});

		test("MultiStepForm changes the step while the browser waits for the new state", async ({ page }) => {
			const body = `<div data-component="MultiStepForm"><form>
				<div data-ref="step" id="s1">1<button type="button" data-ref="nextBtn">Next</button></div><div data-ref="step" id="s2" hidden>2</div></form></div>`;
			await openExample(page, tier, "MultiStepForm", body, { before: recordTransitions });
			await frames(page, 3);
			expect(await page.evaluate(() => window.transitions.length)).toBe(0);
			await page.locator("button").first().click();
			await page.waitForFunction(() => window.transitions.length > 0);
			expect(await page.evaluate(async () => {
				await window.transitions[0].updateCallbackDone;
				return document.querySelector("#s2").hidden;
			})).toBe(false);

			await page.emulateMedia({ reducedMotion: "reduce" });
			await openExample(page, tier, "MultiStepForm", body, { before: recordTransitions });
			await page.locator("button").first().click();
			await expect(page.locator("#s2")).toBeVisible();
			expect(await page.evaluate(() => window.transitions.length)).toBe(0);
		});

		test("Form ignores required fields that a condition hides, and marks only fields that were touched as invalid", async ({ page }) => {
			await openExample(page, tier, "Form", `<div data-component="Form"><form data-ref="form">
				<input name="name" id="name" required><label><input type="checkbox" name="more" value="yes" id="more">More</label>
				<div data-condition="more:yes" id="group"><input name="mail" id="mail" required></div>
				<label><input type="radio" name="size" value="s" id="size" required>S</label><button data-ref="submitBtn">Send</button></form></div>`);
			const filled = () => page.evaluate(() => gia.getComponentFromElement(document.querySelector("[data-component]")).state.requiredInputsFilled);
			await expect(page.locator("#group")).toBeHidden();
			await expect(page.locator("[aria-invalid]")).toHaveCount(0);
			await page.fill("#name", "Ada");
			expect(await filled()).toBe(false); // the radio button
			await page.check("#size");
			await expect.poll(filled).toBe(true);
			await page.check("#more");
			await expect(page.locator("#group")).toBeVisible();
			await expect.poll(filled).toBe(false);
			await page.fill("#mail", "x");
			await expect.poll(filled).toBe(true);
			await page.fill("#mail", "");
			await page.locator("#mail").blur();
			await expect(page.locator("#mail")).toHaveAttribute("aria-invalid", "true");
			await page.evaluate(() => document.querySelector("form").reset());
			await expect(page.locator("#group")).toBeHidden();
			await expect(page.locator("[aria-invalid]")).toHaveCount(0);
			await expect.poll(filled).toBe(false);
		});

		test("Form marks a mistake once the field is left, and unmarks it as soon as it is right", async ({ page }) => {
			await openExample(page, tier, "Form", `<div data-component="Form"><form data-ref="form">
				<input type="email" id="mail" aria-describedby="hint" data-error="Like ada@example.com"><p id="hint">Hint</p><p data-ref="fieldMessage" data-for="mail" id="mail-text"></p>
				<input name="zip" pattern="\\d{4}"><p data-ref="fieldMessage" data-for="zip"></p>
				<input id="server" aria-invalid="true" value="taken"><button data-ref="submitBtn">Send</button></form></div>`);
			const mail = page.locator("#mail");
			const message = page.locator("#mail-text");
			await expect(message).toHaveAttribute("aria-live", "polite");
			await mail.pressSequentially("ada@");
			await expect(mail).not.toHaveAttribute("aria-invalid");
			await expect(message).toBeEmpty();
			await page.keyboard.press("Tab");
			await expect(mail).toHaveAttribute("aria-invalid", "true");
			await expect(mail).toHaveAttribute("aria-describedby", "hint mail-text");
			await expect(message).toHaveText("Like ada@example.com");
			await mail.press("End");
			await mail.pressSequentially("example.com");
			await expect(mail).not.toHaveAttribute("aria-invalid");
			await expect(mail).toHaveAttribute("aria-describedby", "hint");
			await expect(message).toBeEmpty();

			// Without a text of its own, the one of the browser. The name of the field works as well as its ID.
			await page.fill("[name=zip]", "12");
			await page.locator("[name=zip]").blur();
			const zip = page.locator("[data-for=zip]");
			await expect(zip).toHaveText(await page.evaluate(() => document.querySelector("[name=zip]").validationMessage));
			await expect(page.locator("[name=zip]")).toHaveAttribute("aria-describedby", "zip-message");
			// What the server has marked stays until it is changed
			await expect(page.locator("#server")).toHaveAttribute("aria-invalid", "true");
			await page.fill("#server", "free");
			await page.locator("#server").blur();
			await expect(page.locator("#server")).not.toHaveAttribute("aria-invalid");

			await page.evaluate(() => document.querySelector("form").reset());
			await expect(page.locator("[aria-invalid]")).toHaveCount(0);
			await expect(zip).toBeEmpty();
		});

		test("Form doesn't lose the click on the button when a message appears above it", async ({ page }) => {
			await openExample(page, tier, "Form", `<div data-component="Form"><form data-ref="form">
				<input type="email" id="mail"><p data-ref="fieldMessage" data-for="mail" style="margin:0"></p>
				<input id="name" style="display:block" required><button data-ref="submitBtn" style="height:15px;font-size:9px">Send</button></form></div>`);
			await page.fill("#mail", "ada@");
			const { x, y } = await page.locator("button").boundingBox();
			await page.mouse.move(x + 5, y + 5);
			await page.mouse.down();
			await frames(page, 3);
			await expect(page.locator("#mail")).not.toHaveAttribute("aria-invalid");
			await page.mouse.up();
			await expect(page.locator("#mail")).toHaveAttribute("aria-invalid", "true");
			expect((await page.locator("button").boundingBox()).y).toBeGreaterThan(y + 5);
			// Only marked because the form was sent
			await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
			await expect(page.locator("#mail")).toBeFocused();

			// A click somewhere else is enough for the message
			await page.fill("#mail", "ada@example.com");
			await page.fill("#mail", "ada");
			await page.mouse.click(600, 500);
			await expect(page.locator("[data-for=mail]")).not.toBeEmpty();
		});

		for (const novalidate of ["", "novalidate"]) {
			test(`Form shows every mistake when it is sent, and goes to the first one${novalidate && " (novalidate)"}`, async ({ page }) => {
				let requests = 0;
				await page.route("https://assets.test/**", (route) => (requests++, route.fulfill({ json: { success: true }, headers: { "access-control-allow-origin": "*" } })));
				await openExample(page, tier, "Form", `<div data-component="Form" data-options='{"ajaxUrl":"https://assets.test/send"}'><form data-ref="form" ${novalidate}>
					<input id="name" name="name" required><p data-ref="fieldMessage" data-for="name"></p>
					<label><input type="radio" name="size" value="s" required>S</label><label><input type="radio" name="size" value="m">M</label><p data-ref="fieldMessage" data-for="size"></p>
					<input type="email" id="mail" name="mail" required><button data-ref="submitBtn">Send</button></form></div>`);
				await page.click("button");
				await expect(page.locator("#name")).toBeFocused();
				await expect(page.locator("[data-for=name]")).not.toBeEmpty();
				await expect(page.locator("[data-for=size]")).not.toBeEmpty();
				await expect(page.locator("#mail")).toHaveAttribute("aria-invalid", "true");
				// The first of the group stands for all of them
				await page.getByLabel("M", { exact: true }).check();
				await expect(page.locator("[data-for=size]")).toBeEmpty();
				await page.fill("#name", "Ada");
				await expect(page.locator("[data-for=name]")).toBeEmpty();
				// Without a message in the page, the browser takes over: it moves the focus itself
				await page.click("button");
				await expect(page.locator("#mail")).toBeFocused();
				expect(requests).toBe(0);
				await page.fill("#mail", "ada@example.com");
				await expect(page.locator("[aria-invalid]")).toHaveCount(0);
				await page.click("button");
				await expect.poll(() => requests).toBe(1);
			});
		}

		test("UploadField leaves the keyboard to its buttons and takes one file without multiple", async ({ page }) => {
			await openExample(page, tier, "UploadField", `<div data-component="UploadField"><p class="form-dropzone-label">Drop</p><input type="file"></div>`);
			const result = await page.evaluate(async () => {
				const field = document.querySelector("[data-component]");
				const input = field.querySelector("input");
				let opened = 0;
				input.click = () => opened++;
				const dataTransfer = new DataTransfer();
				for (const name of ["a.txt", "b.txt"]) dataTransfer.items.add(new File(["x"], name));
				field.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
				for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
				const press = (target) => target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
				const isUnhandled = press(field.querySelector(".remove-file-btn"));
				return { files: input.files.length, isUnhandled, opened };
			});
			expect(result).toEqual({ files: 1, isUnhandled: true, opened: 0 });
		});

		test("UploadField is a single stop with a name for the keyboard", async ({ page }) => {
			await openExample(page, tier, "UploadField", `<button id="before">before</button><div data-component="UploadField"><input type="file" id="files" multiple><label class="form-dropzone-label" for="files">Drop files</label></div><button id="after">after</button>`);
			const field = page.locator("[data-component]");
			await page.focus("#before");
			await page.keyboard.press("Tab");
			await expect(page.locator("#files")).toBeFocused();
			await expect(field).toHaveClass(/is-focused/);
			// Listens all the time: Playwright only catches the dialog while there is a listener, and needs a moment for it
			let name;
			page.on("filechooser", (chooser) => chooser.setFiles({ name, mimeType: "text/plain", buffer: Buffer.from("x") }));
			await frames(page, 3);
			for (const key of ["Enter", "Space"]) {
				name = `${key}.txt`;
				await page.keyboard.press(key);
				await expect(field.locator(".form-file-item strong")).toHaveText([`${key}.txt`]);
				// The label is hidden now, but still is the name
				await expect(page.locator("#files")).toHaveAccessibleName("Drop files");
			}
			const focused = [];
			for (let i = 0; i < 3; i++) {
				await page.keyboard.press("Tab");
				focused.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label") || document.activeElement.textContent));
			}
			expect(focused).toEqual(["Remove Space.txt", "+ Add more files", "after"]);
			await expect(field).not.toHaveClass(/is-focused/);
		});

		test("UploadField only takes dropped files of the accepted types, and names the others", async ({ page }) => {
			await openExample(page, tier, "UploadField", `<form><div data-component="UploadField"><p class="form-dropzone-label">Drop</p><input type="file" multiple></div></form>`);
			const files = [["a.PNG", "image/png"], ["b.pdf", "application/pdf"], ["c.exe", "application/x-msdownload"], ["d.csv", "application/vnd.ms-excel"], ["e", ""]];
			const drop = (accept, names) => page.evaluate(async ([accept, files]) => {
				const field = document.querySelector("[data-component]");
				const input = field.querySelector("input");
				input.accept = accept;
				const dataTransfer = new DataTransfer();
				for (const [name, type] of files) dataTransfer.items.add(new File(["x"], name, { type }));
				field.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
				for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
				return [[...input.files].map(({ name }) => name).join(" "), field.querySelector("[role=alert]")?.textContent ?? ""];
			}, [accept, files.filter(([name]) => !names || names.includes(name))]);
			const reset = () => page.evaluate(() => document.querySelector("form").reset());
			for (const [accept, taken, rejected] of [
				["", "a.PNG b.pdf c.exe d.csv e", ""],
				["*/*", "a.PNG b.pdf c.exe d.csv e", ""],
				["image/*, .pdf", "a.PNG b.pdf", "c.exe, d.csv, e"],
				["application/pdf,.CSV", "b.pdf d.csv", "a.PNG, c.exe, e"],
				[".png", "a.PNG", "b.pdf, c.exe, d.csv, e"],
			]) {
				expect(await drop(accept), accept).toEqual([taken, rejected && `This type of file is not accepted: ${rejected}`]);
				await reset();
				await expect(page.locator("[role=alert]")).toHaveCount(0);
			}
			// The message belongs to the last files
			expect(await drop(".pdf", ["c.exe"])).toEqual(["", "This type of file is not accepted: c.exe"]);
			expect(await drop(".pdf", ["e"])).toEqual(["", "This type of file is not accepted: e"]);
			expect(await drop(".pdf", ["b.pdf"])).toEqual(["b.pdf", ""]);
		});

		test("RangeSlider sends input while a handle moves and change once it is released", async ({ page }) => {
			await openExample(page, tier, "RangeSlider", `<div data-component="RangeSlider" data-options='{"start":[0,50]}'><div data-ref="slider"></div><input value="0"><input value="50"></div>`, {
				before: () => {
					const handlers = {};
					window.slide = (type, ...args) => handlers[type]?.(...args);
					window.noUiSlider = { create: () => ({ on: (type, handler) => (handlers[type] = handler), get: () => ["0", "50"], set() {}, destroy() {} }) };
					window.events = [];
					for (const type of ["input", "change"]) document.addEventListener(type, (e) => window.events.push(`${type} ${e.target.value}`));
				},
			});
			await page.waitForFunction(() => gia.getComponentFromElement(document.querySelector("[data-component]"))?.isMounted);
			expect(await page.evaluate(() => {
				slide("update", ["10", "50"], 0);
				slide("update", ["20", "50"], 0);
				slide("set", ["20", "50"], 0);
				slide("set", ["20", "50"], 0);
				return window.events;
			})).toEqual(["input 10", "input 20", "change 20"]);
		});

		const list = (name) => `<div data-component="${name}" data-options='{"staggerDelay":0}'><div data-ref="container">
			${["a", "a", "b", "b"].map((type) => `<div data-ref="item" data-type="${type}">${type}</div>`).join("")}</div>
			${["*", "a", "b"].map((value) => `<button data-ref="filter" data-filter-type="type" data-filter-value="${value}">${value}</button>`).join("")}</div>`;
		const visibleItems = () => [...document.querySelectorAll("[data-ref=item]")].filter((el) => el.offsetParent).map((el) => el.textContent).join("");

		for (const name of ["FilterableList", "FilterableListClassic"]) {
			test(`${name} filters without an animation with prefers-reduced-motion`, async ({ page }) => {
				await page.emulateMedia({ reducedMotion: "reduce" });
				await page.goto(`file://${__dirname}/helpers/blank.html`);
				await openExample(page, tier, name, list(name), { before: recordTransitions });
				await page.getByRole("button", { name: "a", exact: true }).click();
				await frames(page, 2);
				expect(await page.evaluate(visibleItems)).toBe("aa");
				expect(await page.evaluate(() => [window.transitions.length, document.getAnimations().length])).toEqual([0, 0]);
			});
		}

		test("FilterableListGSAP keeps items that are visible again when an earlier animation ends", async ({ page }) => {
			await page.goto(`file://${__dirname}/helpers/blank.html`);
			await openExample(page, tier, "FilterableListGSAP", list("FilterableListGSAP"), {
				before: () => {
					window.flips = [];
					window.gsap = {};
					window.Flip = { getState() {}, from: (state, vars) => window.flips.push(vars) };
				},
			});
			await page.waitForFunction(() => gia.getComponentFromElement(document.querySelector("[data-component]"))?.isMounted);
			await page.getByRole("button", { name: "a", exact: true }).click();
			await frames(page, 2);
			await page.getByRole("button", { name: "*", exact: true }).click();
			await frames(page, 2);
			await page.evaluate(() => window.flips[0].onComplete());
			await frames(page, 2);
			expect(await page.evaluate(visibleItems)).toBe("aabb");
			await page.evaluate(() => window.flips[1].onComplete());
			await frames(page, 2);
			expect(await page.evaluate(visibleItems)).toBe("aabb");
		});

		for (const name of ["FilterableList", "FilterableListClassic", "FilterableListGSAP"]) {
			test(`${name} only updates once for each change, and not without one`, async ({ page }) => {
				await page.goto(`file://${__dirname}/helpers/blank.html`);
				await openExample(page, tier, name, `<div data-component="${name}"><input type="search" data-ref="filter" data-filter-type="name-includes"><input type="range" data-ref="filter" data-filter-type="price-min" min="0" max="9" value="0">
					<button data-ref="filter" data-filter-type="type" data-filter-value="*">all</button><button data-ref="resetBtn">reset</button>
					<div data-ref="container"><div data-ref="item" data-name="Apple" data-price="1" data-type="a">a</div><div data-ref="item" data-name="Box" data-price="5" data-type="b">b</div></div></div>`, {
					before: () => (window.gsap = window.Flip = { getState() {}, from() {} }),
				});
				await page.waitForFunction(() => gia.getComponentFromElement(document.querySelector("[data-component]"))?.isMounted);
				await page.evaluate(() => {
					const list = gia.getComponentFromElement(document.querySelector("[data-component]"));
					const { updateList } = list;
					window.updates = [];
					list.updateList = (animate) => (window.updates.push(animate), updateList(animate));
				});
				// Whether each update since the last call was animated. Longer than the delay of the search field.
				const updates = async () => (await page.waitForTimeout(400), page.evaluate(() => window.updates.splice(0)));
				const input = page.locator("input[type=search]");
				const reset = page.getByRole("button", { name: "reset" });

				await input.pressSequentially("app");
				expect(await updates()).toEqual([true]);
				await input.blur();
				expect(await updates()).toEqual([]);
				await page.locator("input[type=range]").fill("1");
				expect(await updates()).toEqual([true]);
				await reset.click();
				expect(await updates()).toEqual([true]);
				await expect(input).toHaveValue("");
				await expect(page.locator("input[type=range]")).toHaveValue("0");
				await reset.click();
				await page.getByRole("button", { name: "all" }).click();
				expect(await updates()).toEqual([]);
				// Leaving the field while the delay is running doesn't wait for it
				await input.pressSequentially("box");
				await input.blur();
				expect(await page.evaluate(() => window.updates.splice(0))).toEqual([true]);
				expect(await updates()).toEqual([]);
				expect(await page.evaluate(visibleItems)).toBe("b");
				// The back button shows the items without an animation
				await page.evaluate(() => {
					history.replaceState(null, "", "?filter-name-includes=apple");
					dispatchEvent(new PopStateEvent("popstate"));
				});
				expect(await updates()).toEqual([false]);
				await expect(input).toHaveValue("apple");
				expect(await page.evaluate(visibleItems)).toBe("a");
			});

			test(`${name} finds a text with a comma again after a reload`, async ({ page }) => {
				await page.addInitScript(() => (window.gsap = window.Flip = {}));
				await page.emulateMedia({ reducedMotion: "reduce" });
				const items = [["Doe, Jane", "a"], ["Jane Roe", "b"], ["John", "c"]].map(([author, type]) => `<div data-ref="item" data-author="${author}" data-type="${type}">${type}</div>`).join("");
				await openUrl(page, tier, name, `<div data-component="${name}"><input type="search" data-ref="filter" data-filter-type="author-includes">
					${["a", "b"].map((value) => `<button data-ref="filter" data-filter-type="type" data-filter-value="${value}">${value}</button>`).join("")}<div data-ref="container">${items}</div></div>`);
				const input = page.locator("input");
				await input.fill("doe, jane");
				await expect.poll(() => page.evaluate(visibleItems)).toBe("a");
				const search = await page.evaluate(() => location.search);
				await page.route("http://gia.test/?*", (route) => route.fallback({ url: "http://gia.test/" }));
				await page.reload();
				await expect(input).toHaveValue("doe, jane");
				await expect.poll(() => page.evaluate(visibleItems)).toBe("a");
				expect(await page.evaluate(() => location.search)).toBe(search);
				// The other filters still have several values
				await page.goto("http://gia.test/?filter-type=a,b");
				await expect.poll(() => page.evaluate(visibleItems)).toBe("ab");
				await expect(page.locator("[aria-pressed=true]")).toHaveCount(2);
			});

			test(`${name} sorts all items before it limits their number`, async ({ page }) => {
				await page.emulateMedia({ reducedMotion: "reduce" });
				await page.goto(`file://${__dirname}/helpers/blank.html`);
				const items = Object.entries({ a: 30, b: 10, c: 50, d: 20, e: 40 }).map(([text, price]) => `<div data-ref="item" data-price="${price}" data-type="${price > 20 ? "high" : "low"}"><a href="#">${text}</a></div>`);
				await openExample(page, tier, name, `<div data-component="${name}" data-options='{"defaultSort":"price:asc","maxItemCount":2}'>
					<button data-ref="filter" data-filter-type="type" data-filter-value="high">high</button><button data-ref="sorter" data-sort-value="price:desc">expensive</button>
					<div data-ref="container">${items.join("")}</div><button data-ref="showMoreBtn"><span data-ref="showMoreBtnCount"></span> more</button></div>`, {
					before: () => (window.gsap = window.Flip = {}),
				});
				const count = page.locator("[data-ref=showMoreBtnCount]");
				await expect.poll(() => page.evaluate(visibleItems)).toBe("bd");
				await expect(count).toHaveText("3");
				await page.getByRole("button", { name: "expensive" }).click();
				await expect.poll(() => page.evaluate(visibleItems)).toBe("ce");
				await page.getByRole("button", { name: "high" }).click();
				await expect.poll(() => page.evaluate(visibleItems)).toBe("ce");
				await expect(count).toHaveText("1");
				await page.getByRole("button", { name: "high" }).click();
				await page.getByRole("button", { name: "more" }).click();
				await expect.poll(() => page.evaluate(visibleItems)).toBe("ceadb");
				// The first one that wasn't there before
				await expect.poll(() => page.evaluate(() => document.activeElement.textContent)).toBe("a");
			});
		}

		test("PongGame doesn't jump after a pause and is sharp on every display", async ({ browser }) => {
			const page = await browser.newPage({ deviceScaleFactor: 2 });
			await openExample(page, tier, "PongGame", `<section data-component="PongGame" style="position:relative;height:400px"><canvas data-ref="canvas" style="position:absolute;width:100%;height:100%"></canvas></section>`, { before: fakeClock });
			// Observers follow the real frames of the browser, everything else the fake ones
			await expect.poll(() => page.evaluate(() => (runFrames(60, 100), gia.getComponentFromElement(document.querySelector("section")).isVisible))).toBe(true);
			const result = await page.evaluate(() => {
				const { width, height } = document.querySelector("canvas");
				const game = gia.getComponentFromElement(document.querySelector("section"));
				game.resetBall();
				runFrames(60, 50);
				const before = game.ballX;
				runFrames(0.1, 10000); // one frame after 10 seconds
				const distance = Math.abs(game.ballX - before);
				// Without a background colour the page shines through, also where the ball has been
				Object.assign(game, { ballX: 200, ballY: 100 });
				game.draw();
				const ballPixel = () => game.ctx.getImageData(410, 210, 1, 1).data[3];
				const drawn = ballPixel();
				game.ballX = 600;
				game.draw();
				return { width, height, distance, drawn, trail: ballPixel() };
			});
			await page.close();
			expect(result.width).toBe(2000);
			expect(result.height).toBe(800);
			expect(result.distance).toBeGreaterThan(0);
			expect(result.distance).toBeLessThan(50);
			expect(result.drawn).toBe(255);
			expect(result.trail).toBe(0);
		});

		test("TodoApp keeps the focus on the task that was toggled", async ({ page }) => {
			await page.goto(`file://${__dirname}/helpers/blank.html`);
			await openExample(page, tier, "TodoApp", `<div data-component="TodoApp"><form data-ref="form"><input data-ref="input"><button>Add</button></form><ul data-ref="list"></ul></div>`);
			for (const text of ["one", "two", "three"]) {
				await page.locator("[data-ref=input]").fill(text);
				await page.keyboard.press("Enter");
				await expect(page.locator("li", { hasText: text })).toHaveCount(1);
			}
			await page.locator("li", { hasText: "two" }).locator(".todo-checkbox").focus();
			await page.keyboard.press("Space");
			await expect(page.locator("li.is-completed")).toHaveText(/two/);
			const focused = () => page.evaluate(() => document.activeElement.closest("li")?.textContent + " " + document.activeElement.className);
			expect(await focused()).toContain("two");
			expect(await focused()).toContain("todo-checkbox");
			// After deleting it, the next task
			await page.locator("li", { hasText: "two" }).locator(".todo-delete-btn").focus();
			await page.keyboard.press("Enter");
			await expect(page.locator("li")).toHaveCount(2);
			expect(await focused()).toContain("three");
		});
	});
}
