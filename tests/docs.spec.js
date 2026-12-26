const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { minify } = require("terser");

// The documentation: that the generated files are up to date, that links lead somewhere, that the code can
// be used, that the API reference lists what the builds have, and that the statements in the guides are true.

test.describe.configure({ mode: "parallel" });

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const markdown = (folder) => fs.readdirSync(path.join(root, folder)).filter((file) => file.endsWith(".md")).map((file) => path.posix.join(folder, file));
const guides = [...markdown("docs"), "docs/examples/readme.md"];
const SKILL = "skills/gia/SKILL.md";
const pages = ["readme.md", "AGENTS.md", SKILL, ...markdown("docs"), ...markdown("docs/examples")];
const tiers = ["full", "mini", "nano"];

const withoutCode = (text) => text.replace(/^```[\s\S]*?^```$/gm, "");
const blocks = (file, language) => [...read(file).matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)\\n\`\`\`$`, "gm"))].map(([, code]) => code);

/** What the builds have. Read by Node.js itself, because Playwright transforms the modules that a test imports. */
const readBuild = (tier) => {
	const script = `
		const gia = await import(${JSON.stringify(pathToFileURL(path.join(root, `dist/gia.${tier}.mjs`)).href)});
		const names = (object) => {
			const all = new Set();
			for (let proto = object; proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
				for (const name of Object.getOwnPropertyNames(proto)) if (name !== "constructor" && !name.startsWith("_")) all.add(name);
			}
			return [...all].sort();
		};
		console.log(JSON.stringify({
			exports: Object.keys(gia).sort(),
			members: ["element", ...names((gia.Component || gia.BaseComponent).prototype)].sort(),
			eventbus: gia.eventbus && names(Object.getPrototypeOf(gia.eventbus)),
			utils: Object.keys(gia.utils).sort(),
			config: Object.fromEntries(["autoBindActions", "autoMountComponents", "attrPrefix"].map((key) => [key, gia.config.get(key)])),
		}));`;
	return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" }));
};

/** The IDs that GitHub gives the headings of a file. */
const anchors = (file) => {
	const seen = new Map();
	return [...withoutCode(read(file)).matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => {
		const id = heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/ /g, "-");
		const count = seen.get(id) || 0;
		seen.set(id, count + 1);
		return count ? `${id}-${count}` : id;
	});
};

test("the generated files are built from the current sources", async () => {
	const { buildDocs } = await import("../scripts/docs.mjs");
	const files = await buildDocs();
	const outdated = [...files].filter(([file, content]) => !fs.existsSync(path.join(root, file)) || read(file) !== content).map(([file]) => file);
	expect(outdated, "run `npm run build:docs`").toEqual([]);
	// A page stays behind when its example is removed
	expect(markdown("docs/examples").filter((file) => !files.has(file))).toEqual([]);
});

test("every link leads to a file and a heading that exist", () => {
	const broken = [];
	const shipped = [...JSON.parse(read("package.json")).files, "readme.md", "LICENSE"];
	for (const page of pages) {
		for (const [, link] of withoutCode(read(page)).matchAll(/\]\((?!<?https?:)([^)]+)\)/g)) {
			const [file, anchor] = link.split("#");
			const target = file ? path.posix.join(path.posix.dirname(page), file) : page;
			if (!fs.existsSync(path.join(root, target))) broken.push(`${page}: ${link}`);
			else if (anchor && !anchors(target).includes(anchor)) broken.push(`${page}: ${link}`);
			// The documentation is also read in node_modules/gia/
			else if (page !== "AGENTS.md" && !shipped.some((entry) => target === entry || target.startsWith(`${entry}/`))) broken.push(`${page}: ${link} is not in the package`);
		}
	}
	expect(broken).toEqual([]);
});

test("the files for agents have absolute links to files that exist", async () => {
	const { RAW } = await import("../scripts/docs.mjs");
	for (const file of ["llms.txt", "llms-full.txt"]) {
		const links = [...withoutCode(read(file)).matchAll(/\]\(([^)]+)\)/g)].map(([, link]) => link);
		expect(links.filter((link) => !/^(https?:|#)/.test(link)), file).toEqual([]);
		const own = links.filter((link) => link.startsWith(RAW)).map((link) => link.slice(RAW.length).split("#")[0]);
		expect(own.length).toBeGreaterThan(10);
		expect(own.filter((target) => !fs.existsSync(path.join(root, target))), file).toEqual([]);
	}
});

test("every guide is listed, and the number of examples is right", () => {
	const listed = [...read("docs/readme.md").matchAll(/^- \[.+?\]\((.+?)\)/gm)].map(([, file]) => `docs/${file}`);
	expect([...listed, "docs/readme.md"].sort()).toEqual([...guides].sort());

	const count = fs.readdirSync(path.join(root, "examples")).filter((file) => file.endsWith(".js")).length;
	for (const page of ["readme.md", "AGENTS.md", SKILL, "plugin/.claude-plugin/plugin.json", ".claude-plugin/marketplace.json", ...guides]) {
		for (const [, number] of read(page).matchAll(/(\d+) (?:finished )?(?:components|examples)\b/g)) expect(Number(number), page).toBe(count);
	}
});

test("nothing tells anybody to install the package that is called gia on npm", () => {
	for (const page of ["readme.md", ...guides]) {
		for (const code of blocks(page, "bash")) expect(code, page).not.toMatch(/^(?:npm|pnpm|yarn|bun) .*(?:install|add|i) gia\b/m);
	}
});

test("the skill and the plugin are complete", () => {
	const [, name, description] = /^---\nname: (.+)\ndescription: (.+)\n[\s\S]*?^---$/m.exec(read(SKILL));
	expect(name).toBe(path.basename(path.dirname(SKILL)));
	// The limit of the format. YAML would read ": " as the start of a value
	expect(description.length).toBeLessThanOrEqual(1024);
	expect(description).not.toMatch(/: | #/);
	for (const [, file] of read(SKILL).matchAll(/^- `([\w/-]+\.md)`: /gm)) expect(fs.existsSync(path.join(root, "docs", file)), file).toBe(true);

	const plugin = JSON.parse(read("plugin/.claude-plugin/plugin.json"));
	const { plugins } = JSON.parse(read(".claude-plugin/marketplace.json"));
	expect(plugins.map((entry) => [entry.name, entry.source])).toEqual([[plugin.name, "./plugin"]]);
	// With a package.json, Claude Code would install the dependencies of this repository
	expect(fs.readdirSync(path.join(root, "plugin")).sort()).toEqual([".claude-plugin", "docs", "examples", "skills"]);
	// Read from the index, because a checkout on Windows can turn a link into a text file
	const links = execFileSync("git", ["ls-files", "-s", "plugin"], { cwd: root, encoding: "utf8" }).split("\n").filter((line) => line.startsWith("120000"));
	expect(links.map((line) => line.split("\t")[1])).toEqual(["plugin/docs", "plugin/examples", "plugin/skills"]);
});

test("the JavaScript in the guides can be parsed, and what it imports exists", async () => {
	const exported = Object.fromEntries(tiers.map((tier) => [tier, readBuild(tier).exports]));
	const wrong = [];
	for (const page of ["readme.md", SKILL, ...guides]) {
		for (const code of blocks(page, "javascript")) {
			const options = { module: true, compress: false, mangle: false };
			// Some show only the methods of a class
			await minify(code, options).catch(() => minify(`class Example extends Component {\n${code}\n}`, options)).catch((error) => wrong.push(`${page}: ${error.message}\n${code}`));
			for (const [, names, tier = "full"] of code.matchAll(/import \{ (.+?) \} from "gia(?:\/(\w+))?"/g)) {
				for (const name of names.split(", ")) if (!exported[tier].includes(name)) wrong.push(`${page}: import { ${name} }`);
			}
			for (const [, name] of code.matchAll(/\bgia\.(\w+)/g)) if (!exported.full.includes(name)) wrong.push(`${page}: gia.${name}`);
		}
	}
	expect(wrong).toEqual([]);
});

test("the TypeScript in the guides has no type errors", () => {
	const folder = test.info().outputPath("typescript");
	fs.mkdirSync(folder, { recursive: true });
	const files = guides.flatMap((page) => blocks(page, "typescript")).map((code, i) => {
		fs.writeFileSync(path.join(folder, `example-${i}.ts`), code);
		return `example-${i}.ts`;
	});
	expect(files.length).toBeGreaterThan(0);
	const { compilerOptions } = JSON.parse(read("tsconfig.json"));
	const paths = Object.fromEntries(Object.entries(compilerOptions.paths).map(([name, [file]]) => [name, [path.join(root, file)]]));
	fs.writeFileSync(path.join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: { ...compilerOptions, types: [], paths }, files }));
	let output = "";
	try {
		execFileSync(process.execPath, [path.join(root, "node_modules/typescript/bin/tsc"), "-p", folder], { encoding: "utf8" });
	} catch (error) {
		output = error.stdout || error.message;
	}
	expect(output).toBe("");
});

test.describe("the API reference", () => {
	const api = read("docs/api.md");
	const section = (name) => new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m").exec(api)[1];
	/** The names in the first column of the tables that say in which builds they are. */
	const documented = (text, tier) =>
		[...text.matchAll(/^\| `(\w+)[^`]*` \| (All|Full, Mini|Full) \|/gm)].filter(([, , builds]) => builds === "All" || builds.toLowerCase().split(", ").includes(tier)).map(([, name]) => name).sort();

	for (const tier of tiers) {
		test(`lists every export, method and property of ${tier}`, () => {
			const { exports, members } = readBuild(tier);
			expect(documented(section("Exports"), tier)).toEqual(exports);
			expect(documented(section("Component"), tier)).toEqual(members);
		});
	}

	test("lists the methods of eventbus and utils, and the defaults of config", () => {
		const { eventbus, utils, config } = readBuild("full");
		const names = (object) => [...api.matchAll(new RegExp(`^\\| \`${object}\\.(\\w+)\\(`, "gm"))].map(([, name]) => name).sort();
		expect(names("utils")).toEqual(utils);
		// The build shortens the private names of the bus to a letter or two
		expect(names("eventbus")).toEqual(eventbus.filter((name) => name.length > 2 || name === "on"));
		for (const [key, value] of Object.entries(config)) expect(api).toContain(`| \`${key}\` | \`${JSON.stringify(value)}\` |`);
	});
});

const open = async (page, tier) => {
	await page.setViewportSize({ width: 800, height: 600 });
	await page.setContent("<main></main>");
	await page.addScriptTag({ path: path.join(root, `dist/gia.${tier}.umd.js`) });
};

for (const file of ["readme.md", "docs/getting-started.md"]) {
	for (const tier of ["full", "mini"]) {
		test(`the first component in ${file} works as it is written, with ${tier}`, async ({ page }) => {
			await open(page, tier);
			const html = blocks(file, "html").find((code) => code.includes('data-component="Counter"'));
			const script = blocks(file, "javascript").find((code) => code.includes("class Counter"));
			await page.locator("main").evaluate((main, markup) => (main.innerHTML = markup), html);
			await page.addScriptTag({ content: `{${script.replace(/^import (\{.+?\}) from "gia";$/m, "const $1 = gia;")}}` });
			await page.getByRole("button", { name: "Increase" }).click();
			await page.getByRole("button", { name: "Increase" }).click();
			await page.getByRole("button", { name: "Decrease" }).click();
			await expect(page.locator("output")).toHaveText("5");
			await expect(page.locator('[data-component="Counter"]')).toHaveAttribute("data-count", "5");
		});
	}
}

const runExample = async (page, file, name) => {
	const script = blocks(file, "javascript").find((code) => code.includes(`class ${name} extends`));
	await page.addScriptTag({ content: `{ const { Component, loadComponents, register } = gia;\n${script}\nregister(${name}, { name: "${name}" }); }` });
	await page.evaluate(() => gia.loadComponents());
};

test("the list in docs/mounting.md mounts what it loads, and can be destroyed while it does", async ({ page }) => {
	const errors = [];
	page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
	await open(page, "mini");
	let answer;
	await page.route("https://shop.test/products", async (route) => {
		if (answer) await answer;
		await route.fulfill({ contentType: "text/html", headers: { "access-control-allow-origin": "*" }, body: '<li data-component="Product"></li>' }).catch(() => {});
	});
	await page.evaluate(() => {
		document.querySelector("main").innerHTML = '<div data-component="ProductList" data-url="https://shop.test/products"><ul data-ref="list"></ul><button data-ref="more">More</button></div>';
		window.mounted = 0;
		gia.register(class extends gia.Component { mount() { window.mounted++; } }, { name: "Product" });
	});
	await runExample(page, "docs/mounting.md", "ProductList");
	const list = page.locator('[data-component="ProductList"]');
	for (const count of [1, 2]) {
		await page.getByRole("button").click();
		await expect(page.locator("li")).toHaveCount(count);
		await expect(list).toHaveAttribute("data-is-loading", "false");
	}
	expect(await page.evaluate(() => window.mounted)).toBe(2);

	let send;
	answer = new Promise((resolve) => (send = resolve));
	await page.getByRole("button").click();
	await expect(list).toHaveAttribute("data-is-loading", "true");
	await page.evaluate(() => gia.removeComponents());
	send();
	await page.waitForTimeout(100);
	await expect(page.locator("li")).toHaveCount(2);
	expect(errors).toEqual([]);
});

test("the menu in docs/events.md closes on a click outside and with Escape", async ({ page }) => {
	await open(page, "nano");
	await page.evaluate(() => {
		document.querySelector("main").innerHTML = '<div data-component="Dropdown"><button data-ref="button">Menu</button><p>Inside</p></div><p>Outside</p>';
		gia.Component = gia.BaseComponent;
	});
	await runExample(page, "docs/events.md", "Dropdown");
	const button = page.getByRole("button");
	const expectOpen = (isOpen) => expect(button).toHaveAttribute("aria-expanded", String(isOpen));
	await expectOpen(false);
	await button.click();
	await expectOpen(true);
	await page.getByText("Inside").click();
	await expectOpen(true);
	await page.getByText("Outside").click();
	await expectOpen(false);
	await button.click();
	await expectOpen(true);
	await page.keyboard.press("Escape");
	await expectOpen(false);
});

for (const tier of tiers) {
	test.describe(`what the guides say is true for ${tier}`, () => {
		test.beforeEach(async ({ page }) => {
			await open(page, tier);
			await page.evaluate(() => {
				window.Base = gia.Component || gia.BaseComponent;
				window.wait = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));
				window.put = (html) => {
					const wrapper = document.createElement("div");
					wrapper.innerHTML = html;
					document.querySelector("main").append(wrapper);
					return wrapper.firstElementChild;
				};
				window.create = async (Class, html = "<div></div>", options) => {
					const instance = gia.createInstance(put(html), "Example", Class, options);
					await wait();
					return instance;
				};
			});
		});

		test("common mistakes", async ({ page }) => {
			const result = await page.evaluate(async () => {
				const found = {};

				const fields = await create(class extends Base { ref = { button: null }; options = { speed: 300 }; }, '<div data-speed="500"><button data-ref="button"></button></div>');
				found.classFields = [fields.ref.button, fields.options.speed];

				found.boundMethods = [];
				const bound = await create(class extends Base {
					mount() {
						this.listen("click", this._open);
						this.listen("click", this.open);
					}
					_open() { found.boundMethods.push(this instanceof Base); }
					open() { found.boundMethods.push(this instanceof Base); }
				});
				bound.element.click();

				found.ownFind = (await create(class extends Base { find() { return "mine"; } })).find("div");

				let calls = 0;
				const list = await create(class extends Base {
					constructor(element) {
						super(element);
						this.setState({ items: [] });
					}
					stateChange() { calls++; }
				});
				list.state.items.push(1);
				list.setState({ items: list.state.items });
				await wait();
				found.sameArray = calls;
				list.setState({ items: [...list.state.items, 2] });
				await wait();
				found.newArray = calls;

				const state = await create(class extends Base { mount() { this.setState({ isOpen: false }); } });
				state.setState({ isOpen: true });
				found.stateAtOnce = [state.state.isOpen, state.element.dataset.isOpen];

				let cleanups = 0;
				const later = await create(class extends Base { async mount() { return () => cleanups++; } });
				gia.destroyInstance(later.element);
				found.asyncCleanup = cleanups;

				class WithDefaults extends Base {
					constructor(element) {
						super(element);
						this.options = { pagination: { clickable: false, type: "dots" }, speed: null };
					}
				}
				const { options } = await create(WithDefaults, `<div data-options='{"pagination": {"clickable": true}}' data-speed="500" data-other="1"></div>`);
				found.options = options;

				let unmounted = 0;
				const removed = await create(class extends Base { unmount() { unmounted++; } });
				removed.element.remove();
				await wait();
				found.unmountedByRemove = unmounted;

				const refs = await create(class extends Base {
					constructor(element) {
						super(element);
						this.ref = { late: null };
					}
				});
				refs.element.innerHTML = '<b data-ref="late"></b>';
				found.lateRef = [!!refs.ref.late];
				refs.updateRefs();
				found.lateRef.push(!!refs.ref.late);

				document.querySelector("main").id = "main";
				const { warn } = console;
				let warnings = 0;
				console.warn = () => warnings++;
				gia.removeComponents(null);
				found.removeWithoutElement = [warnings];
				gia.removeComponents("#main");
				found.removeWithoutElement.push(warnings, !!gia.getComponentFromElement(refs.element));
				console.warn = warn;

				const merged = await create(class extends Base {
					constructor(element) {
						super(element);
						const pagination = { clickable: false, type: "dots" };
						this.options = { speed: 300, pagination, id: null, zip: "", items: [] };
						this.options.pagination = { ...pagination, ...this.options.pagination };
					}
				}, `<div data-options='{"pagination": {"clickable": true}}' data-id="007" data-zip="007" data-items="[1, 2]"></div>`);
				found.mergedOptions = merged.options;

				if (Base.prototype.observeResize) {
					await create(class extends Base {
						mount() {
							this.observeResize(null, () => {});
							this.observeIntersection(undefined, () => {});
							found.observeNothing = "went on";
						}
					});
				}
				return found;
			});
			expect(result).toEqual({
				classFields: [null, 300],
				boundMethods: [false, true],
				ownFind: "mine",
				sameArray: 1,
				newArray: 2,
				stateAtOnce: [true, tier === "nano" ? undefined : "false"],
				asyncCleanup: 0,
				options: { pagination: { clickable: true }, speed: 500 },
				unmountedByRemove: 0,
				lateRef: [false, true],
				removeWithoutElement: [0, 1, true],
				mergedOptions: { speed: 300, pagination: { clickable: true, type: "dots" }, id: 7, zip: "007", items: "[1, 2]" },
				...(tier === "nano" ? {} : { observeNothing: "went on" }),
			});
		});

		test("mounting", async ({ page }) => {
			const result = await page.evaluate(async () => {
				const found = { mountedAtOnce: {} };
				for (const name of ["Component", "BaseComponent"]) {
					if (gia[name]) found.mountedAtOnce[name] = gia.createInstance(put("<i></i>"), "Example", class extends gia[name] {}).isMounted;
				}

				found.order = [];
				class Low extends Base { mount() { found.order.push("low"); } }
				class High extends Base { static priority = 10; mount() { found.order.push("high"); } }
				class Plain extends gia.BaseComponent { static priority = -10; mount() { found.order.push("plain"); } }
				put('<i data-component="Low"></i><i data-component="High"></i><i data-component="Plain"></i>');
				gia.loadComponents({ Low, High, Plain });
				await wait();

				let requests = 0;
				let mounted = 0;
				class Lazy extends Base { mount() { mounted++; } }
				put('<i data-component="Lazy"></i>');
				gia.loadComponents({ Lazy: () => (requests++, Promise.resolve({ default: Lazy })) });
				await wait();
				found.lazy = [requests, mounted];

				let actions = 0;
				gia.config.set("autoBindActions", true);
				const action = await create(class extends Base { go() { actions++; } }, '<i data-action="click->go"></i>');
				action.element.click();
				gia.config.set("autoBindActions", false);
				found.actions = actions;

				found.failed = [];
				const failing = await create(class extends Base { mount() { throw new Error("on purpose"); } unmount() { found.failed.push("unmount"); } });
				found.failed.push(failing.isMounted);
				gia.destroyInstance(failing.element);

				let during;
				const gone = await create(class extends Base {
					constructor(element) {
						super(element);
						this.ref = { child: null };
					}
					unmount() { during = [!!this.element, !!this.ref.child, this.isMounted, this.signal.aborted]; }
				}, '<div><b data-ref="child"></b></div>');
				gia.destroyInstance(gone.element);
				found.destroyed = [during, gone.element, gone.ref];
				return found;
			});
			expect(result).toEqual({
				mountedAtOnce: tier === "nano" ? { BaseComponent: true } : { Component: false, BaseComponent: true },
				// In Nano all three are a BaseComponent
				order: tier === "nano" ? ["high", "low", "plain"] : ["plain", "high", "low"],
				lazy: [1, tier === "full" ? 1 : 0],
				actions: tier === "full" ? 1 : 0,
				failed: [true, "unmount"],
				destroyed: [[true, true, false, true], null, null],
			});
		});

		test("options, prefixes and frames", async ({ page }) => {
			const result = await page.evaluate(async () => {
				const found = {};
				class Parent extends Base {
					constructor(element, options) {
						super(element, options);
						this.options = { closeOnEscape: true, align: "left", zip: "", speed: 1 };
					}
				}
				class Child extends Parent {
					constructor(element, options) {
						super(element, options);
						this.options = { align: "right" };
					}
				}
				found.options = (await create(Child, `<i data-zip="007" data-speed="2" data-options='{"speed": 3}'></i>`, { closeOnEscape: false, speed: 9 })).options;

				gia.config.set("attrPrefix", "g");
				const prefixed = await create(class extends Base {
					constructor(element) {
						super(element);
						this.ref = { one: null, two: null };
						this.options = { a: 0, b: 0 };
					}
				}, '<div g-a="1" data-b="2"><b g-ref="one"></b><b data-ref="two"></b></div>');
				found.prefix = [prefixed.getRef("one"), !!prefixed.ref.one, !!prefixed.ref.two, prefixed.options];
				gia.config.set("attrPrefix", "data");

				found.frames = [];
				let frame = 1;
				gia.mutate(() => {
					found.frames.push(`write ${frame}`);
					gia.measure(() => found.frames.push(`read in write ${frame}`));
				});
				gia.measure(() => {
					found.frames.push(`read ${frame}`);
					gia.mutate(() => found.frames.push(`write in read ${frame}`));
				});
				requestAnimationFrame(() => frame++);
				await wait(100);

				let wildcards = 0;
				const bus = await create(class extends Base { mount() { this.on("cart:*", () => wildcards++); } });
				bus.emit("cart:add");
				found.wildcards = wildcards;

				let payload;
				const listener = await create(class extends Base { mount() { this.on("saved", (data) => (payload = data)); } });
				listener.emit("saved", 5);
				found.payload = payload;
				return found;
			});
			expect(result).toEqual({
				options: { closeOnEscape: false, align: "right", zip: "007", speed: 3 },
				prefix: ['[g-ref="one"]', true, false, { a: 1, b: 2 }],
				frames: ["read 1", "write 1", "write in read 1", "read in write 2"],
				wildcards: tier === "full" ? 1 : 0,
				payload: { _name: "saved" },
			});
		});

		test("observers", async ({ page }) => {
			test.skip(tier === "nano", "has none");
			const result = await page.evaluate(async () => {
				const calls = { intersection: 0, resize: 0, query: 0, scroll: 0, windowResize: 0 };
				const found = {};
				await create(class extends Base {
					mount() {
						this.observeIntersection(this.element, () => calls.intersection++);
						this.observeResize(this.element, () => calls.resize++);
						this.observeMediaQuery("(min-width: 1px)", () => calls.query++);
						found.atOnce = { ...calls };
						this.observeScroll(() => calls.scroll++);
						this.observeWindowResize(() => calls.windowResize++);
					}
				}, "<div>Text</div>");
				await wait(150);
				found.later = { ...calls };

				// The first call with `once` may say that the element is not visible
				const entries = [];
				const spacer = put('<div style="height: 2000px"></div>');
				await create(class extends Base { mount() { this.observeIntersection(this.element, ([entry]) => entries.push(entry.isIntersecting), { once: true }); } }, "<div>Below</div>");
				await wait(150);
				spacer.remove();
				await wait(150);
				found.once = entries;
				return found;
			});
			expect(result).toEqual({
				atOnce: { intersection: 0, resize: 0, query: 1, scroll: 0, windowResize: 0 },
				later: { intersection: 1, resize: 1, query: 1, scroll: 0, windowResize: 0 },
				once: [false, true],
			});
		});
	});
}
