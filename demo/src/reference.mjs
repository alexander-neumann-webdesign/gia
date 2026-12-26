/** The options and custom properties of an example in Markdown, for docs/examples/ and for "Copy for AI" in the demo. */

export const RAW = "https://raw.githubusercontent.com/alexander-neumann-webdesign/gia/master/";

export const inline = (value) => `\`${value}\``;
const table = (head, rows) =>
	[head, head.map(() => "---"), ...rows].map((cells) => `| ${cells.map((cell) => String(cell).replace(/\|/g, "\\|")).join(" | ")} |`).join("\n");

const typeOf = ({ default: value, choices, unit, type }) => {
	if (choices) return choices.map((choice) => inline(JSON.stringify(choice))).join(", ");
	const name = type === "number" ? "number" : Array.isArray(value) ? "array" : value === null ? "any" : typeof value;
	return `${name}${unit ? ` (${unit})` : ""}${value === null ? " or `null`" : ""}`;
};

/** The attribute that a placeholder of the markup stands in, e.g. aria-orientation for `aria-orientation="{{orientation}}"`. */
export const placeOf = (html, key) => {
	const attribute = new RegExp(`([\\w-]+)="[^"]*\\{\\{${key}\\}\\}`).exec(html)?.[1];
	return attribute ? inline(attribute) : "the text";
};

export const optionsTable = ({ options }) =>
	table(["Option", "Type", "Default", "Description"], Object.entries(options).map(([key, field]) => [inline(key), typeOf(field), inline(JSON.stringify(field.default)), field.description]));

export const attributesTable = ({ html, attributes }) =>
	table(["Where", "Type", "In the example", "Description"], Object.entries(attributes).map(([key, field]) => [placeOf(html, key), typeOf(field), inline(field.default), field.description]));

export const stylesTable = ({ styles }) =>
	table(["Property", "Default", "Description"], Object.entries(styles).map(([key, field]) => [inline(key), inline(`${field.default}${field.unit || ""}`), field.description]));

/**
 * What an AI has to know about an example, in front of its code and behind it. The page puts the code in between, with
 * the chosen options.
 */
export const aiContext = (component) => {
	const { name, description, notes = [], library, libraryOption, uses = [], more } = component;
	const start = [
		`# ${name}, an example component for Gia`,
		description,
		`Gia (https://github.com/alexander-neumann-webdesign/gia) is a small framework that attaches JavaScript components to HTML from the server. The npm package called \`gia\` is a different one. Read the rules for working with it first: ${RAW}llms.txt`,
		`These are all files of the component. Its script needs the global \`gia\` or the import at its top, and \`gia.loadComponents()\` has to be called once per page. Buttons (\`.btn\`), form fields and type come from the website.`,
		[
			...notes.map((note) => `- ${note}`),
			library && `- It loads ${library} on demand${libraryOption ? `, but only with the option \`${libraryOption}\`` : ""}. The tags below belong on the page once.`,
			...uses.map((other) => `- The markup also uses the example ${other}: ${RAW}docs/examples/${other}.md`),
		].filter(Boolean).join("\n"),
	];
	const end = [
		Object.keys(component.options).length && `## Options\n\nThey are set as JSON in \`data-options\`.\n\n${optionsTable(component)}`,
		more,
		component.attributes && `## Values in the markup\n\n${attributesTable(component)}`,
		component.styles && `## Custom properties\n\n${stylesTable(component)}`,
	];
	return [start, end].map((parts) => parts.filter(Boolean).join("\n\n"));
};
