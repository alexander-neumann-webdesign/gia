export default {
	name: "Accordion",
	description: "Questions and answers in native details elements, animated to their real height. A link with the ID of an item opens it.",
	icon: `<path d="M14 10h68M14 54h68"/><path class="soft" d="M14 24h68v18H14z"/><path d="M14 24h68M14 42h68M20 17h30M20 48h24"/><path d="M20 31h44M20 36h30"/><path class="a" d="M74 14v6m-3-3h6M71 48h6"/>`,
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
		<summary>Can I bring my bike?</summary>
		<div class="content">
			<p>Yes, on every boat and without a ticket of its own. In summer there is room for twelve, so be there a little earlier.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-2" {{options}}>
		<summary>What happens if the weather is bad?</summary>
		<div class="content">
			<p>Tickets for a cancelled crossing stay valid for a year. If you would rather have the money back, tell us within 14 days.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-3" {{options}}>
		<summary>Is there anything to eat on board?</summary>
		<div class="content">
			<p>Coffee, soup and buns on the car ferry. The small boats only have a view.</p>
		</div>
	</details>
</div>`,
};
