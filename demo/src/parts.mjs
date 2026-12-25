/** Markup that several previews need around their component. It isn't part of the code that is shown. */

const sections = [
	["Where the boats go", "Eleven islands, one timetable. The small boats run all year, the car ferry from April to October."],
	["Before you board", "Be at the pier ten minutes before departure. Bikes go on last and come off first."],
	["When the wind picks up", "Above force seven the outer islands are cut off. The timetable shows it within a minute."],
	["Staying overnight", "Nine of the islands have rooms. In July they are full by March, so book the bed before the boat."],
	["Coming back", "The last boat waits for nobody except the school class from Norholm. They know who they are."],
];

/** A page to scroll through, for components that react to the scroll position. */
export const article = ({ image = "gallery-6.jpg", title = "Out to the islands and back", count = 5 } = {}) => `<article class="page">
	<img class="page__image" src="../assets/img/${image}" alt="" width="1200" height="800">
	<h1>${title}</h1>
${sections
	.slice(0, count)
	.map(([heading, text]) => `	<h2>${heading}</h2>\n	<p>${text}</p>\n	<p>Skerry Line has been crossing the sound since 1927, first with the mail, then with the milk, and today mostly with people who want to look at the sea for a while.</p>`)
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
