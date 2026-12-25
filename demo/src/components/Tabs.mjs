export default {
	name: "Tabs",
	description: "Tabs with arrow key navigation. The panels change in a view transition, and a link with the ID of a tab opens it.",
	icon: `<rect x="14" y="22" width="68" height="34" rx="3"/><path class="af" d="M14 12a3 3 0 0 1 3-3h17a3 3 0 0 1 3 3v13H14z"/><path d="M43 14h14M64 14h12M22 34h50M22 42h34"/>`,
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
	<div data-ref="tabList" role="tablist" aria-orientation="{{orientation}}" aria-label="Your trip">
		<button type="button" data-ref="tab" role="tab" id="tab-timetable" aria-controls="panel-timetable" aria-selected="true">Timetable</button>
		<button type="button" data-ref="tab" role="tab" id="tab-fares" aria-controls="panel-fares" aria-selected="false" tabindex="-1">Fares</button>
		<button type="button" data-ref="tab" role="tab" id="tab-board" aria-controls="panel-board" aria-selected="false" tabindex="-1">On board</button>
	</div>
	<div class="tab-panels">
		<div data-ref="panel" role="tabpanel" id="panel-timetable" aria-labelledby="tab-timetable">
			<h3>Every hour from 6 am</h3>
			<p>The first boat leaves Aldersund at six, the last one comes back at eleven at night. On Sundays everything starts two hours later.</p>
			<p>The crossing takes 35 minutes, or 50 if the car ferry is running instead.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-fares" aria-labelledby="tab-fares" hidden>
			<h3>One fare for every island</h3>
			<p>9 euros there and back. Children under twelve and dogs travel free.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-board" aria-labelledby="tab-board" hidden>
			<h3>Sit outside</h3>
			<p>There are 40 seats on the upper deck, blankets in the box next to the stairs, and coffee as soon as the boat has left the harbour.</p>
		</div>
	</div>
</div>`,
};
