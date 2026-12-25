/** Markup that several previews need around their component. It isn't part of the code that is shown. */

const sections = [
	["Structure first", "Content decides about the layout, not the other way round. Every page starts as plain HTML that already works."],
	["Then the details", "Spacing, type and colour follow one system, so a new section fits in without another exception."],
	["Movement with a reason", "An animation shows where something comes from or where it goes. If it doesn't, it is left out."],
	["Fast by default", "Scripts load when they are needed. What the browser can do by itself is left to the browser."],
	["Made to last", "Clear names, small files and no surprises, so the next change is as easy as the first one."],
];

/** A page to scroll through, for components that react to the scroll position. */
export const article = ({ image = "art-1.svg", title = "Websites that stay simple", count = 5 } = {}) => `<article class="page">
	<img class="page__image" src="../assets/img/${image}" alt="" width="1200" height="800">
	<h1>${title}</h1>
${sections
	.slice(0, count)
	.map(([heading, text]) => `	<h2>${heading}</h2>\n	<p>${text}</p>\n	<p>Good interfaces are quiet. They answer at once, stay out of the way, and leave the attention to what the visitor has come for.</p>`)
	.join("\n")}
</article>`;

/** Empty space that says what to do with it. */
export const scrollHint = (text = "Scroll down") => `<div class="scroll-hint">${text}</div>`;

/** Answers the forms instead of a server, a second later. */
export const fakeServer = `<script>
	((original) => {
		window.fetch = (url, options) => {
			if (!String(url).includes("admin-ajax.php")) return original(url, options);
			return new Promise((resolve) => setTimeout(() => resolve(Response.json({ success: !String(url).includes("error") })), 1000));
		};
	})(window.fetch);
</script>`;
