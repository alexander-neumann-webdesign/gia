export default {
	name: "Tabs",
	description: "Tabs with arrow key navigation. The panels slide and fade into each other, and a link with the ID of a tab opens it.",
	keywords: "tabbed content switch",
	notes: [
		"Changes the panels without an animation if the visitor prefers reduced motion.",
	],
	layout: "wide",
	height: 400,
	url: true,
	options: {},
	attributes: {
		orientation: { default: "horizontal", choices: ["horizontal", "vertical"], description: "Also decides which arrow keys change the tab." },
	},
	styles: {
		"--tabs-duration": { default: 0.3, min: 0, max: 1.5, step: 0.05, unit: "s", description: "Time the marker needs to reach the next tab." },
	},
	presets: [
		{ name: "Horizontal", options: {} },
		{ name: "Vertical", options: {}, attributes: { orientation: "vertical" } },
	],
	html: `<div data-component="Tabs">
	<div data-ref="tabList" role="tablist" aria-orientation="{{orientation}}" aria-label="Plans">
		<button type="button" data-ref="tab" role="tab" id="tab-features" aria-controls="panel-features" aria-selected="true">Features</button>
		<button type="button" data-ref="tab" role="tab" id="tab-pricing" aria-controls="panel-pricing" aria-selected="false" tabindex="-1">Pricing</button>
		<button type="button" data-ref="tab" role="tab" id="tab-support" aria-controls="panel-support" aria-selected="false" tabindex="-1">Support</button>
	</div>
	<div class="tab-panels">
		<div data-ref="panel" role="tabpanel" id="panel-features" aria-labelledby="tab-features">
			<h3>Everything in one place</h3>
			<p>Pages, forms, redirects and statistics share one interface, so nobody has to remember five logins.</p>
			<p>New features arrive every two weeks, and nothing changes its place overnight.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-pricing" aria-labelledby="tab-pricing" hidden>
			<h3>One price per website</h3>
			<p>29 euros a month, with as many people as you like. The first 14 days are free.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-support" aria-labelledby="tab-support" hidden>
			<h3>Answers from people</h3>
			<p>On working days you hear back within two hours, from somebody who can look at the problem right away.</p>
		</div>
	</div>
</div>`,
};
