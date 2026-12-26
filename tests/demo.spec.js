const { test, expect } = require("@playwright/test");
const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { compile } = require("sass");

// The demo: that it shows what is in examples/, that the options are described as they are, and that the
// playground changes the preview and the code.

test.describe.configure({ mode: "parallel" });

const root = path.join(__dirname, "..");
const names = fs.readdirSync(path.join(root, "examples")).filter((file) => file.endsWith(".js")).map((file) => file.slice(0, -3));
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("the demo is built from the current sources", async () => {
	const { buildDemo } = await import("../scripts/demo.mjs");
	// The size depends on the zlib of the Node.js version
	const comparable = (html) => html?.replace(/<strong>[\d.]+ KB<\/strong>/, "");
	const outdated = [];
	for (const [file, content] of await buildDemo()) {
		const current = fs.existsSync(path.join(root, file)) ? read(file) : undefined;
		if (comparable(current) !== comparable(content)) outdated.push(file);
	}
	expect(outdated, "run `npm run build:demo`").toEqual([]);
});

test("every example has a stylesheet, a template and a page", () => {
	const missing = names.flatMap((name) =>
		[`examples/${name}.scss`, `examples/${name}.php`, `demo/src/components/${name}.mjs`, `demo/pages/${name}.html`].filter((file) => !fs.existsSync(path.join(root, file))),
	);
	expect(missing).toEqual([]);
});

test("the options are described with their real defaults", async ({ page }) => {
	await page.goto("about:blank");
	await page.addScriptTag({ path: path.join(root, "dist/gia.mini.umd.js") });
	const wrong = {};
	for (const name of names) {
		const { default: component } = await import(`../demo/src/components/${name}.mjs`);
		await page.addScriptTag({ path: path.join(root, `examples/${name}.js`) });
		const defaults = await page.evaluate((n) => {
			const element = document.createElement(n === "Accordion" ? "details" : "div");
			return new gia.components[n](element).options;
		}, name);
		for (const key of component.undocumented || []) delete defaults[key];
		const described = Object.fromEntries(Object.entries(component.options).map(([key, field]) => [key, field.default]));
		// Has already been replaced by the number in the text, or by 100 without one
		if (name === "CountUp") defaults.end = null;
		try {
			expect(described).toEqual(defaults);
		} catch {
			wrong[name] = { described, defaults };
		}
	}
	expect(wrong).toEqual({});
});

test("the custom properties exist in the SCSS with the described values", async () => {
	const wrong = [];
	for (const name of names) {
		const { default: component } = await import(`../demo/src/components/${name}.mjs`);
		const scss = read(`examples/${name}.scss`);
		for (const [key, field] of Object.entries(component.styles || {})) {
			const value = new RegExp(`${key}:\\s*([^;]+);`).exec(scss)?.[1];
			if (value !== `${field.default}${field.unit || ""}`) wrong.push(`${name} ${key}: ${value}`);
		}
	}
	expect(wrong).toEqual([]);
});

test("the examples share the same colours and easing, and every file brings what it uses", () => {
	const documented = new Map();
	for (const [, properties, values] of read("docs/examples/readme.md").matchAll(/^\| (`--(?:color|ease)-.+?) \| (.+?) \| /gm)) {
		const defaults = [...values.matchAll(/`(.+?)`/g)].map(([, value]) => value);
		[...properties.matchAll(/`(--.+?)`/g)].forEach(([, property], i) => documented.set(property, defaults[i]));
	}
	const problems = [];
	for (const name of names.filter((name) => name !== "ThemeToggle")) { // Its styles are the themes themselves
		const scss = read(`examples/${name}.scss`);
		const [block = "", body = ""] = /^:where\(:root\) \{\n([\s\S]*?)\n\}/m.exec(scss) || [];
		const defaults = new Map([...body.matchAll(/^\t(--[\w-]+): (.+);$/gm)].map(([, property, value]) => [property, value]));
		for (const [property, value] of defaults) if (documented.get(property) !== value) problems.push(`${name}: ${property} is ${value}`);

		const rest = scss.replace(block, "");
		const used = new Set([...`${rest}${read(`examples/${name}.js`)}`.matchAll(/--(?:color|ease)-[\w-]+/g)].map(([property]) => property));
		for (const property of used) if (!defaults.has(property)) problems.push(`${name}: ${property} has no default`);
		for (const property of defaults.keys()) if (!used.has(property)) problems.push(`${name}: ${property} isn't used`);
		if (/^\$/m.test(rest)) problems.push(`${name}: has an SCSS variable`);
		if (/cubic-bezier\(/.test(rest)) problems.push(`${name}: has a curve of its own`);
		if (/var\(--(?:color|ease)-[\w-]+,/.test(rest)) problems.push(`${name}: repeats a default`);
	}
	expect(problems).toEqual([]);
});

test("a website replaces the shared properties, whatever the order of the files, and can change them at any time", async ({ page }) => {
	const css = compile(path.join(root, "examples/Modal.scss")).css;
	const site = ":root { --color-surface: rgb(1, 2, 3) }";
	const background = () => page.evaluate(() => getComputedStyle(document.querySelector("dialog")).backgroundColor);
	for (const styles of [[css], [css, site], [site, css]]) {
		await page.setContent(`${styles.map((style) => `<style>${style}</style>`).join("")}<dialog open data-component="Modal"></dialog>`);
		expect(await background()).toBe(styles.length === 1 ? "rgb(255, 255, 255)" : "rgb(1, 2, 3)");
	}
	await page.evaluate(() => document.documentElement.style.setProperty("--color-surface", "rgb(4, 5, 6)"));
	expect(await background()).toBe("rgb(4, 5, 6)");
	await page.evaluate(() => document.body.style.setProperty("--color-surface", "rgb(7, 8, 9)"));
	expect(await background()).toBe("rgb(7, 8, 9)");
});

test.describe("the templates", () => {
	test.skip(spawnSync("php", ["-v"]).status !== 0, "needs PHP");

	const cards = [{ title: "Design", text: "Interfaces" }, { title: "Code", text: "WordPress" }];
	const args = {
		Accordion: { items: [{ question: "How long does it take?", answer: "<p>Four weeks.</p>" }, { question: "Is it fast?", answer: "<p>Yes.</p>" }] },
		BottomSheet: { id: "my-sheet", title: "Members", content: "<p>Ada</p>" },
		ClipboardCopy: { text: 'SAVE"20' },
		CountUp: { text: "1,500+", label: "requests" },
		FilterableList: { items: [{ name: "Apple", shape: "circle", color: "red", price: 10 }, { name: "Box", shape: "square", color: "blue", price: 20 }] },
		ImageComparison: { before: 1, after: 2 },
		ImageHolder: { image: 1 },
		LightboxGallery: { images: [1, 2] },
		Magnetic: { text: "Book", url: "/book" },
		MapLibreMap: { locations: [{ lng: 16.4, lat: 48.2, title: "Vienna" }] },
		Marquee: { items: ["Design", "Code"] },
		MatterPhysicsBackground: { title: "Playful", text: "Click." },
		Modal: { id: "my-modal", title: "Delete?", content: "<p>Really?</p>" },
		MultipleSelect: { name: "fruits", label: "Fruits", choices: { apple: "Apple" } },
		OpenStreetMap: { locations: [{ lat: 48.2, lng: 16.4, title: "Vienna" }] },
		Reveal: { items: cards },
		ScrollEffect: { images: [1, 2, 3] },
		Slider: { images: [1, 2] },
		SplitText: { text: "Good <em>design</em>" },
		Tabs: { label: "Plans", items: [{ title: "Features", content: "<p>All.</p>" }, { title: "Pricing", content: "<p>29 euros.</p>" }] },
		TextFit: { text: "Made to fit" },
		Tooltip: { text: "Export", tooltip: "As a PDF" },
		TooltipNative: { items: [{ text: "Profile", tooltip: "Your name" }, { text: "Team", tooltip: "Your people" }] },
		VideoHolder: { video: 1 },
		VideoPlayer: { video: 1, subtitles: 2 },
	};
	args.FilterableListClassic = args.FilterableListGSAP = args.FilterableList;

	for (const name of names) {
		test(`${name}.php gives markup that the component works with`, async ({ page }) => {
			const html = execFileSync("php", ["-d", "error_reporting=E_ALL", "-d", "display_errors=stderr", path.join(root, "tests/helpers/template.php"), path.join(root, `examples/${name}.php`), JSON.stringify(args[name] || {})], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
			const { default: component } = await import(`../demo/src/components/${name}.mjs`);

			await page.route(/^https:/, (route) => route.abort());
			await page.setContent(html);
			await page.addScriptTag({ path: path.join(root, "dist/gia.mini.umd.js") });
			await page.addScriptTag({ path: path.join(root, `examples/${name}.js`) });
			const result = await page.evaluate((n) => {
				const element = document.querySelector(`[data-component="${n}"]`);
				const missing = [];
				const options = element.getAttribute("data-options");
				const instance = new gia.components[n](element);
				// In the constructor, a single ref is null as long as there is no such element
				for (const [key, value] of Object.entries(instance.ref)) if (!value || value.length === 0) missing.push(key);
				return { missing, options: options && JSON.parse(options), used: instance.options };
			}, name);

			// The same refs as in the markup of the demo. Lists that only the demo has are no part of the template.
			const demo = await page.evaluate(([n, markup]) => {
				const element = document.createElement("div");
				element.innerHTML = markup;
				const instance = new gia.components[n](element.querySelector(`[data-component="${n}"]`));
				return Object.entries(instance.ref).filter(([, value]) => !value || value.length === 0).map(([key]) => key);
			}, [name, component.html.replace("{{options}}", "")]);
			expect(result.missing.filter((key) => !demo.includes(key))).toEqual([]);
			// PHP sends an empty array as [], which must not get in the way of the defaults
			if (result.options) for (const [key, value] of Object.entries(result.options)) expect(result.used[key]).toEqual(value);
		});
	}

	test("text in the templates is escaped", () => {
		const attack = '"><img src=x onerror=alert(1)>';
		const template = (name, data) => execFileSync("php", [path.join(root, "tests/helpers/template.php"), path.join(root, `examples/${name}.php`), JSON.stringify(data)], { encoding: "utf8" });
		for (const [name, data] of Object.entries({
			ClipboardCopy: { text: attack },
			CountUp: { text: attack, label: attack },
			FilterableList: { items: [{ name: attack, shape: attack, color: attack, price: attack }] },
			Magnetic: { text: attack },
			MapLibreMap: { locations: [{ lng: 1, lat: 1, title: attack }] },
			Modal: { id: attack, button: attack, title: attack },
			MultipleSelect: { name: attack, label: attack, choices: { [attack]: attack } },
			Reveal: { items: [{ title: attack, text: attack }] },
			TextFit: { text: attack },
			Tooltip: { text: attack, tooltip: attack },
			UploadField: { name: attack, accept: attack },
		})) {
			expect(template(name, data), name).not.toContain("<img src=x");
		}
	});
});

test.describe("the playground", () => {
	const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4", ".vtt": "text/vtt" };
	let server;
	test.beforeAll(async () => {
		server = http.createServer((request, response) => {
			fs.readFile(path.join(root, decodeURIComponent(request.url.split("?")[0])), (error, body) => {
				if (error) response.writeHead(404).end();
				else response.writeHead(200, { "content-type": types[path.extname(request.url.split("?")[0])] }).end(body);
			});
		});
		await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	});
	test.afterAll(() => server.close());

	// With the mini build as well, like the examples
	const open = async (page, name, { tier = "full", search = "" } = {}) => {
		const errors = [];
		page.on("pageerror", (error) => errors.push(error.message));
		await page.route(/^https:/, (route) => route.abort());
		await page.route("**/gia.full.umd.js", (route) => route.fulfill({ contentType: "text/javascript", path: path.join(root, `dist/gia.${tier}.umd.js`) }));
		await page.goto(`http://127.0.0.1:${server.address().port}/demo/pages/${name}.html${search}`);
		const preview = page.frameLocator("iframe");
		await expect(page.locator(".playground")).toHaveAttribute("data-is-ready", "true");
		return { errors, preview };
	};
	const control = (page, key) => page.locator(`[data-ref=control][data-key="${key}"]`);
	const code = (page, id) => page.locator(`#panel-${id} code`);

	for (const tier of ["full", "mini"]) {
		test(`options change the preview, the HTML and the PHP with the ${tier} build`, async ({ page }) => {
			const { errors, preview } = await open(page, "Accordion", { tier });
			await expect(code(page, "html")).not.toContainText("data-options");
			await expect(code(page, "php")).toContainText("$options = [];");

			await control(page, "closeOthers").getByRole("switch").check();
			await control(page, "icon").getByRole("radio", { name: "arrow" }).check();
			await expect(preview.locator(".accordion-icon--arrow")).toHaveCount(3);
			await expect(code(page, "html")).toContainText(`data-options='{"closeOthers":true,"icon":"arrow"}'`);
			await expect(code(page, "php")).toContainText("$options = [\n\t'closeOthers' => true,\n\t'icon'        => 'arrow',\n];");

			// The preview really has the option
			await preview.getByText("Can we edit the content ourselves?").click();
			await expect(preview.locator("details[open]")).toHaveCount(1);

			await control(page, "icon").getByRole("button", { name: "Reset icon" }).click();
			await expect(preview.locator(".accordion-icon--plus")).toHaveCount(3);
			await expect(code(page, "html")).toContainText(`data-options='{"closeOthers":true}'`);
			expect(errors).toEqual([]);
		});
	}

	test("options that are read while they are needed don't start the component again", async ({ page }) => {
		const { preview } = await open(page, "PongGame");
		const game = preview.locator(".pong-section");
		await game.evaluate((element) => (element.isTheSame = true));
		await control(page, "paddleHeight").getByRole("slider").fill("250");
		await expect.poll(() => game.evaluate((element) => [element.isTheSame, gia.getComponentFromElement(element).options.paddleHeight])).toEqual([true, 250]);
		await expect(control(page, "paddleHeight").getByRole("spinbutton")).toHaveValue("250");
	});

	test("custom properties change the preview and the SCSS", async ({ page }) => {
		const { preview } = await open(page, "Modal");
		await control(page, "--modal-width").getByRole("spinbutton").fill("20");
		await expect(code(page, "scss")).toContainText("--modal-width: 20rem;");
		await preview.getByRole("button", { name: "Delete project" }).click();
		await expect.poll(() => preview.locator("dialog").evaluate((dialog) => dialog.offsetWidth)).toBe(320);
		// It reports what it does
		await expect(page.locator("[data-ref=state]")).toContainText('data-is-open="true"');
	});

	test("variants, Reset all and the URL", async ({ page }) => {
		const { preview } = await open(page, "CountUp");
		const resetAll = page.getByRole("button", { name: "Reset all" });
		await expect(resetAll).toBeHidden(); // Nothing to reset yet
		await page.getByRole("button", { name: "From the options" }).click();
		await expect(code(page, "html")).toContainText('"prefix":"$"');
		await expect(resetAll).toBeHidden();
		await control(page, "duration").getByRole("spinbutton").fill("200");
		await control(page, "suffix").getByRole("textbox").fill(" a day's work");
		await expect(preview.locator("[data-component=CountUp]")).toHaveText("$250.50 a day's work");
		// An apostrophe ends the attribute, so it has to be written differently
		await expect(code(page, "html")).toContainText("a day&#39;s work");
		await expect(code(page, "php")).toContainText("' a day\\'s work'");

		await page.reload();
		await expect(page.getByRole("button", { name: "From the options" })).toHaveAttribute("aria-pressed", "true");
		await expect(control(page, "duration").getByRole("spinbutton")).toHaveValue("200");
		await expect(preview.locator("[data-component=CountUp]")).toHaveText("$250.50 a day's work");

		await resetAll.click();
		await expect(control(page, "duration").getByRole("spinbutton")).toHaveValue("2000");
		await expect(page).toHaveURL(/setup=%7B%22preset%22%3A2%7D$/);
		await expect(resetAll).toBeHidden();
	});

	test("a broken setup in the URL is ignored", async ({ page }) => {
		for (const setup of ["{", "null", '{"preset":9}', '{"preset":0,"options":{"duration":"<img>","unknown":1,"constructor":2}}']) {
			const { errors } = await open(page, "CountUp", { search: `?setup=${encodeURIComponent(setup)}` });
			await expect(control(page, "duration").getByRole("spinbutton")).toHaveValue("2000");
			expect(errors).toEqual([]);
			await page.unrouteAll();
		}
	});

	test("copies the code that is shown", async ({ page, context }) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"]);
		await open(page, "Accordion");
		const clipboard = () => page.evaluate(() => navigator.clipboard.readText());

		await control(page, "closeOthers").getByRole("switch").check();
		await page.getByRole("tab", { name: "PHP" }).click();
		await page.getByRole("button", { name: "Copy PHP" }).click();
		await expect(page.locator("[data-ref=copyStatus]")).toHaveText("Copied");
		expect(await clipboard()).toBe(read("examples/Accordion.php").replace("$options = [];", "$options = [\n\t'closeOthers' => true,\n];"));

		await page.getByRole("tab", { name: "SCSS" }).click();
		await page.getByRole("button", { name: "Copy SCSS" }).click();
		await expect.poll(clipboard).toBe(read("examples/Accordion.scss"));

		await page.getByRole("tab", { name: "JS" }).click();
		await page.getByRole("button", { name: "Copy JS" }).click();
		await expect.poll(clipboard).toBe(read("examples/Accordion.js"));

		await page.getByRole("radio", { name: "ES module" }).check();
		await page.getByRole("button", { name: "Copy JS" }).click();
		await expect.poll(clipboard).toMatch(/^import \{ Component, register \} from "gia";\n\nexport default class Accordion extends Component \{[\s\S]*\nregister\(Accordion, \{ name: "Accordion" \}\);\n$/);
	});

	test("Copy for AI has all files with the chosen options, and what an AI has to know", async ({ page, context }) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"]);
		await open(page, "Slider");
		const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
		const button = page.getByRole("button", { name: "Copy for AI" });

		await control(page, "loop").getByRole("switch").uncheck();
		await control(page, "--slide-size").getByRole("spinbutton").fill("50");
		await button.click();
		await expect(page.locator("[data-ref=copyStatus]")).toHaveText("Copied");
		await expect(button).toHaveAttribute("data-copied", "");
		await expect(page.locator("[data-ref=copy]")).not.toHaveAttribute("data-copied");

		const text = await clipboard();
		expect(text.match(/^#+ .+$/gm)).toEqual(["# Slider, an example component for Gia", "## HTML", "## PHP", "## SCSS", "## JS", "## Library", "## Options", "## Custom properties"]);
		expect(text).toContain(`<div class="slider-wrapper" data-component="Slider" data-options='{"loop":false}'>`);
		expect(text).toContain("'loop' => false,");
		expect(text).toContain("--slide-size: 50%;");
		expect(text).toContain(read("examples/Slider.js").trim());
		expect(text).toContain("| `loop` | boolean | `true` | The first slide follows the last one. |");
		expect(text).toContain("https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/llms.txt");
		// Every block of code is closed
		expect(text.match(/^```/gm).length % 2).toBe(0);

		// The other button takes over the message, and the code for bundlers is copied as well
		await page.getByRole("tab", { name: "JS" }).click();
		await expect(button).not.toHaveAttribute("data-copied");
		await page.getByRole("radio", { name: "ES module" }).check();
		await button.click();
		await expect.poll(clipboard).toContain('import { Component, register } from "gia";');
	});

	test("every page works, at the width of a phone too", async ({ page }) => {
		test.slow(); // loads every page
		await page.setViewportSize({ width: 390, height: 800 });
		const problems = {};
		for (const name of names) {
			const { errors } = await open(page, name);
			const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
			if (errors.length || overflow > 0) problems[name] = { errors, overflow };
			page.removeAllListeners("pageerror");
			await page.unrouteAll();
		}
		expect(problems).toEqual({});
	});

	test("the navigation finds components", async ({ page }) => {
		await open(page, "Accordion");
		await page.keyboard.press("/");
		await page.keyboard.type("lightbox");
		await expect(page.locator(".sidebar li:visible")).toHaveText(["LightboxGallery"]);
		// By what it does as well, with the words in any order
		for (const [query, name] of [["faq", "Accordion"], ["carousel", "Slider"], ["Dark Mode", "ThemeToggle"], ["cards sticky", "ScrollEffect"], ["odometer", "CountUp"]]) {
			await page.getByRole("searchbox").fill(query);
			await expect(page.locator(".sidebar li:visible"), query).toHaveText([name]);
		}
		await page.getByRole("searchbox").fill("lightbox");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/LightboxGallery\.html$/);
	});

	for (const tier of ["full", "mini"]) {
		test(`the overview filters the components and changes the Marquee with the ${tier} build`, async ({ page }) => {
			const errors = [];
			page.on("pageerror", (error) => errors.push(error.message));
			await page.route("**/gia.full.umd.js", (route) => route.fulfill({ contentType: "text/javascript", path: path.join(root, `dist/gia.${tier}.umd.js`) }));
			await page.goto(`http://127.0.0.1:${server.address().port}/demo/index.html`);
			const cards = page.locator(".cards li:visible strong");
			await expect(cards).toHaveCount(names.length);

			await page.getByRole("button", { name: "Overlays" }).click();
			await expect(cards).toHaveText([/^BottomSheet/, /^Modal/, /^Toaster/]);
			await page.getByRole("searchbox").fill("dialog");
			await expect(cards).toHaveText([/^Modal/]);
			await page.getByRole("searchbox").fill("nothing like that");
			await expect(cards).toHaveCount(0);
			await expect(page.locator(".overview__empty")).toBeVisible();

			const attributes = page.locator(".try [data-ref=code]");
			await expect(attributes).toHaveText('data-component="Marquee"');
			await page.getByRole("slider", { name: "speed" }).fill("4");
			await page.getByRole("radio", { name: "right" }).check();
			await expect(attributes).toHaveText(`data-component="Marquee" data-options='{"speed":4,"direction":"right"}'`);
			// It goes on with the new values, without a second start
			expect(await page.evaluate(() => gia.getComponentFromElement(document.querySelector(".try [data-component=Marquee]")).baseSpeed)).toBe(4);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});
	}
});

test("the code for bundlers is valid", async () => {
	await import("../demo/assets/js/shared.js");
	for (const name of names) {
		const code = globalThis.giaDemo.toModule(read(`examples/${name}.js`), name);
		expect(code).not.toMatch(/\bgia\./);
		expect(code).toContain(`export default class ${name} `);
		expect(code).toMatch(new RegExp(`^register\\(${name}, \\{ name: "${name}"(, priority: -?\\d+)? \\}\\);$`, "m"));
		// Only the syntax: "gia" isn't installed here
		const { status, stderr } = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: code, encoding: "utf8" });
		expect(status, `${name}: ${stderr}`).toBe(0);
	}
});
