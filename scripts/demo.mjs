/**
 * Builds the demo: node scripts/demo.mjs
 *
 * What is shown and what can be copied come from the same files, examples/<Name>.js, .scss and .php.
 * demo/src/components/<Name>.mjs adds the markup of the preview and describes the options. From these it writes
 *   demo/index.html            the overview
 *   demo/pages/<Name>.html     the page of a component
 *   demo/preview/<Name>.html   the component on its own, which that page embeds
 *   demo/assets/css/*.css      the styles of the demo itself
 *   demo/assets/img/*.svg      the images in the previews
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { compileAsync } from "sass";
import { minify } from "terser";
import { drawArt } from "../demo/src/art.mjs";
import list from "../demo/src/categories.mjs";
import { componentPage, overviewPage, previewPage } from "../demo/src/templates.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = (path) => readFile(join(root, path), "utf8");

const gzipSize = async (code) => {
	const { code: minified } = await minify(code, { ecma: 2020, compress: { passes: 2 } });
	return `${(gzipSync(minified, { level: 9 }).length / 1000).toFixed(1)} KB`;
};

/** @returns {Promise<Map<string, string>>} the path of every file, relative to the repository, and its content */
export async function buildDemo() {
	const categories = await Promise.all(
		list.map(async ({ components, ...category }) => ({
			...category,
			id: category.name.toLowerCase().replace(/[^a-z]+/g, "-"),
			components: await Promise.all(components.map(async (file) => ({ ...(await import(`../demo/src/components/${file}.mjs`)).default }))),
		})),
	);
	const all = categories.flatMap((category) => category.components);
	const byName = new Map(all.map((component) => [component.name, component]));
	const files = new Map();

	const compile = async (path) => (await compileAsync(join(root, path))).css;
	const styles = new Map(await Promise.all(all.map(async ({ name }) => [name, await compile(`examples/${name}.scss`)])));

	await Promise.all(
		all.map(async (component, i) => {
			const { name } = component;
			const [js, scss, php] = await Promise.all(["js", "scss", "php"].map((extension) => source(`examples/${name}.${extension}`)));
			// The other examples in a preview bring their styles and libraries along
			component.usedComponents = (component.uses || []).map((other) => byName.get(other));
			const css = [...(component.uses || []), name].map((other) => styles.get(other)).join("\n");

			files.set(`demo/pages/${name}.html`, componentPage({
				component, categories,
				sources: { js: js.trim(), scss: scss.trim(), php: php.trim() },
				size: await gzipSize(js),
				previous: all[i - 1],
				next: all[i + 1],
			}));
			files.set(`demo/preview/${name}.html`, previewPage({ component, css }));
		}),
	);

	files.set("demo/index.html", overviewPage({ categories, count: all.length }));
	for (const [name, svg] of drawArt()) files.set(`demo/assets/img/${name}`, svg);
	for (const name of ["demo", "preview"]) files.set(`demo/assets/css/${name}.css`, `${await compile(`demo/assets/css/${name}.scss`)}\n`);
	return files;
}

/** Writes only what has changed, so the dev server doesn't reload for nothing. */
export async function writeDemo() {
	const files = await buildDemo();
	await mkdir(join(root, "demo/preview"), { recursive: true });
	const written = [];
	for (const [path, content] of files) {
		if ((await source(path).catch(() => null)) === content) continue;
		await writeFile(join(root, path), content);
		written.push(path);
	}
	return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const written = await writeDemo();
	console.log(written.length ? `Wrote ${written.length} files of the demo` : "The demo is up to date");
}
