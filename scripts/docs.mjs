/**
 * Builds the generated part of the documentation: node scripts/docs.mjs
 *
 *   docs/examples/<Name>.md   the reference of an example, from demo/src/components/<Name>.mjs and examples/<Name>.php
 *   docs/examples/readme.md   only the list between the <!-- list --> comments, the rest is written by hand
 *   llms.txt                  the overview for AI agents, from docs/readme.md and docs/ai-agents.md
 *   llms-full.txt             all guides and the API reference in one file
 *   skills/gia/SKILL.md       only what is between the <!-- pages -->, <!-- rules --> and <!-- examples --> comments
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import list from "../demo/src/categories.mjs";
import { assetTags, presetHtml } from "../demo/src/templates.mjs";

const { changedOptions, cleanHtml } = globalThis.giaDemo;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = (path) => readFile(join(root, path), "utf8");

export const RAW = "https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/";
const DEMO = "https://alexander-neumann-webdesign.github.io/gia/demo/pages/";

const fence = (language, code) => `\`\`\`${language}\n${code}\n\`\`\``;
const inline = (value) => `\`${value}\``;
const table = (head, rows) =>
	[head, head.map(() => "---"), ...rows].map((cells) => `| ${cells.map((cell) => String(cell).replace(/\|/g, "\\|")).join(" | ")} |`).join("\n");

/* ---------------------------------------------------------------- The examples */

const typeOf = ({ default: value, choices, unit, type }) => {
	if (choices) return choices.map((choice) => inline(JSON.stringify(choice))).join(", ");
	const name = type === "number" ? "number" : Array.isArray(value) ? "array" : value === null ? "any" : typeof value;
	return `${name}${unit ? ` (${unit})` : ""}${value === null ? " or `null`" : ""}`;
};

/** The attribute that a placeholder of the markup stands in, e.g. aria-orientation for `aria-orientation="{{orientation}}"`. */
const placeOf = (html, key) => {
	const attribute = new RegExp(`([\\w-]+)="[^"]*\\{\\{${key}\\}\\}`).exec(html)?.[1];
	return attribute ? inline(attribute) : "the text";
};

const presetText = (component, preset) => {
	const parts = [];
	const options = changedOptions(component.options, { ...preset.options });
	if (Object.keys(options).length) parts.push(inline(`data-options='${JSON.stringify(options)}'`));
	for (const [key, value] of Object.entries(preset.attributes || {})) parts.push(`${placeOf(component.html, key)} is ${inline(value)}`);
	for (const [key, value] of Object.entries(preset.styles || {})) parts.push(inline(`${key}: ${value}${component.styles[key]?.unit || ""}`));
	return parts.join(", ");
};

const examplePage = (component, php) => {
	const { name } = component;
	const usage = /\/\*\*\n([\s\S]*?)\n \*\//.exec(php)[1].replace(/^ \* ?/gm, "");
	const needs = [
		component.library && `${component.library}, which is loaded on demand. Put the [tags of the library](#library) on the page.`,
		component.uses && `${component.uses.map((other) => `the example [${other}](${other}.md)`).join(" and ")}, for the markup below.`,
	].filter(Boolean);
	const variants = component.presets.slice(1);

	const sections = [
		`<!-- Built by scripts/docs.mjs from demo/src/components/${name}.mjs and examples/${name}.php. Run \`npm run build:docs\` instead of editing it. -->`,
		`# ${name}`,
		component.description,
		`[Try it in the demo](${DEMO}${name}.html) · Files: [${name}.js](../../examples/${name}.js), [${name}.scss](../../examples/${name}.scss), [${name}.php](../../examples/${name}.php) · [How to use an example](readme.md#use-an-example)`,
		needs.length && needs.map((text) => `**Needs** ${text}`).join("\n\n"),
		component.notes && component.notes.map((note) => `- ${note}`).join("\n"),
		`## Markup`,
		fence("html", cleanHtml(presetHtml(component))),
	];
	if (component.assets) {
		sections.push(`## Library`, `Once per page. The component turns \`data-src\` and \`data-href\` into \`src\` and \`href\` when it needs the files.`, fence("html", assetTags(component)));
	}
	sections.push(`## Options`);
	const options = Object.entries(component.options);
	sections.push(
		options.length
			? table(["Option", "Type", "Default", "Description"], options.map(([key, field]) => [inline(key), typeOf(field), inline(JSON.stringify(field.default)), field.description]))
			: "None.",
	);
	if (options.length) {
		const isList = ([, field]) => field.default !== null && typeof field.default === "object";
		const single = options.find((option) => !isList(option));
		sections.push(
			`Set them [in the markup](../options.md): together as JSON in \`data-options\`${single ? `, or one by one, e.g. \`data-${single[0].replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}\`` : ""}.${options.some(isList) && single ? " Lists only work as JSON." : ""}`,
		);
	}
	if (component.more) sections.push(component.more);
	if (component.attributes) {
		sections.push(
			`## Values in the markup`,
			table(["Where", "Type", "In the example", "Description"], Object.entries(component.attributes).map(([key, field]) => [placeOf(component.html, key), typeOf(field), inline(field.default), field.description])),
		);
	}
	if (component.styles) {
		sections.push(
			`## Custom properties`,
			table(["Property", "Default", "Description"], Object.entries(component.styles).map(([key, field]) => [inline(key), inline(`${field.default}${field.unit || ""}`), field.description])),
		);
	}
	if (variants.length) {
		sections.push(`## Variants`);
		for (const preset of variants) {
			const text = presetText(component, preset);
			sections.push(`**${preset.name}**${text ? `: ${text}` : ""}`);
			if (preset.html) sections.push(fence("html", cleanHtml(presetHtml(component, preset))));
		}
	}
	sections.push(`## WordPress`, `From the head of \`examples/${name}.php\`:`, fence("text", usage));
	return `${sections.filter(Boolean).join("\n\n")}\n`;
};

/* ---------------------------------------------------------------- The files for AI agents */

/** Replaces what is between `<!-- name -->` and `<!-- /name -->`. */
const fill = (markdown, name, content) => {
	const region = new RegExp(`(<!-- ${name} -->)[\\s\\S]*(<!-- /${name} -->)`);
	if (!region.test(markdown)) throw new Error(`There is no <!-- ${name} --> … <!-- /${name} -->`);
	return markdown.replace(region, (match, start, end) => `${start}\n\n${content}\n\n${end}`);
};

/** Makes the links of a file in the repository absolute, but not what looks like a link in its code. */
const absoluteLinks = (markdown, path) =>
	markdown
		.split(/(^```[\s\S]*?^```$)/m)
		.map((part, i) => (i % 2 ? part : part.replace(/\]\((?!https?:|#)([^)#]+)(#[^)]*)?\)/g, (match, file, hash = "") => `](${RAW}${posix.join(posix.dirname(path), file)}${hash})`)))
		.join("");

/** @returns {Promise<Map<string, string>>} the path of every generated file, relative to the repository, and its content */
export async function buildDocs() {
	const files = new Map();
	const categories = await Promise.all(
		list.map(async ({ name, components }) => ({
			name,
			components: await Promise.all(components.map(async (file) => (await import(`../demo/src/components/${file}.mjs`)).default)),
		})),
	);
	const all = categories.flatMap(({ components }) => components);
	for (const component of all) files.set(`docs/examples/${component.name}.md`, examplePage(component, await source(`examples/${component.name}.php`)));

	const entry = ({ name, description }) => `- [${name}](${name}.md): ${description}`;
	const overview = categories.map(({ name, components }) => `### ${name}\n\n${components.map(entry).join("\n")}`).join("\n\n");
	files.set("docs/examples/readme.md", fill(await source("docs/examples/readme.md"), "list", overview));

	// "# Title", the introduction, then the lists of pages
	const index = await source("docs/readme.md");
	const [, introduction, pages] = /^# .+\n\n([\s\S]+?)\n\n(## [\s\S]+)$/.exec(index);
	// The rules for the AGENTS.md of a project
	const rules = /^```markdown\n## Gia\n\n.+\n\n([\s\S]+?)\n```$/m.exec(await source("docs/ai-agents.md"))[1];
	const start = `# Gia

> ${introduction}

Install it with \`npm install github:alexander-neumann-webdesign/gia\`, or load a file from \`dist/\` with a script tag. The npm package called \`gia\` is a different framework: never run \`npm install gia\`. Where Gia is installed with npm, these pages are also in \`node_modules/gia/docs/\`.

${rules}`;

	files.set("llms.txt", `${start}

${absoluteLinks(pages, "docs/readme.md").trim()}

## Examples

${absoluteLinks(all.map(entry).join("\n"), "docs/examples/readme.md")}

## Optional

- [llms-full.txt](${RAW}llms-full.txt): All guides and the API reference in one file
`);

	// The skill has no links to the pages, because it can be copied without them
	const pageList = [...pages.matchAll(/^- \[.+?\]\((.+?)\): (.+)$/gm)].filter(([, file]) => file !== "ai-agents.md").map(([, file, text]) => `- \`${file}\`: ${text}`);
	const names = categories.map(({ name, components }) => `- ${name}: ${components.map((component) => component.name).join(", ")}`);
	let skill = await source("skills/gia/SKILL.md");
	skill = fill(skill, "pages", pageList.join("\n"));
	skill = fill(skill, "rules", rules);
	files.set("skills/gia/SKILL.md", fill(skill, "examples", names.join("\n")));

	const guides = [...pages.matchAll(/^- \[.+?\]\(([\w-]+\.md)\)/gm)].map(([, file]) => `docs/${file}`).filter((path) => path !== "docs/ai-agents.md");
	const texts = await Promise.all(guides.map(async (path) => absoluteLinks(await source(path), path).trim()));
	files.set("llms-full.txt", `${start}

The examples have a page each, listed in ${RAW}docs/examples/readme.md

${texts.map((text) => `---\n\n${text}`).join("\n\n")}
`);
	return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const written = [];
	for (const [path, content] of await buildDocs()) {
		if ((await source(path).catch(() => null)) === content) continue;
		await writeFile(join(root, path), content);
		written.push(path);
	}
	console.log(written.length ? `Wrote ${written.length} files of the documentation` : "The documentation is up to date");
}
