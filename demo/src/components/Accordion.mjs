export default {
	name: "Accordion",
	description: "Questions and answers in native details elements, animated to their real height. A link with the ID of an item opens it.",
	keywords: "faq questions answers collapse expand disclosure toggle",
	notes: [
		"Opens and closes without an animation if the visitor prefers reduced motion.",
	],
	layout: "wide",
	height: 440,
	url: true,
	options: {
		closeOthers: { default: false, description: "Only one item of a group stays open." },
		group: { default: null, type: "text", placeholder: "null", description: "Joins items that don't have the same parent element into one group." },
		icon: { default: "plus", choices: ["plus", "arrow", "none"], description: "The icon that is added to every summary." },
		animationDuration: { default: 500, min: 0, max: 1500, step: 50, unit: "ms", description: "Only for browsers without interpolate-size, which JavaScript has to animate." },
	},
	styles: {
		"--accordion-duration": { default: 0.4, min: 0.1, max: 1.5, step: 0.05, unit: "s", description: "Time it takes to open and close." },
	},
	presets: [
		{ name: "FAQ", options: {} },
		{ name: "One at a time", options: { closeOthers: true, icon: "arrow" } },
	],
	html: `<div class="accordion">
	<details data-component="Accordion" id="faq-1" {{options}} open>
		<summary>How long does a project take?</summary>
		<div class="content">
			<p>Between four and twelve weeks, depending on the size. You see the first working version after ten days.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-2" {{options}}>
		<summary>Can we edit the content ourselves?</summary>
		<div class="content">
			<p>Yes, all of it. Texts, images and pages are changed in WordPress, without touching the design.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-3" {{options}}>
		<summary>What happens after the launch?</summary>
		<div class="content">
			<p>Updates, backups and small changes are part of the maintenance. You can cancel it every month.</p>
		</div>
	</details>
</div>`,
};
