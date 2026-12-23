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

const openDemo = async (page, tier, name) => {
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.route(/^https?:/, (route) =>
		route.request().url().includes("matter-js") ? route.fulfill({ contentType: "text/javascript", body: matterStub }) : route.abort(),
	);
	await page.route("**/gia.full.umd.js", (route) =>
		route.fulfill({ contentType: "text/javascript", path: path.join(root, `dist/gia.${tier}.umd.js`) }),
	);
	await page.goto("file://" + path.join(root, `demo/pages/${name}.html`));
	// Some examples wait until they are near the viewport
	await page.locator(`[data-component="${name}"]`).evaluate((el) => el.scrollIntoView({ block: "center" }));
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
