export default {
	name: "ClipboardCopy",
	description: "A button that copies a text and says so. It keeps its width while the label changes.",
	icon: `<rect class="soft" x="14" y="18" width="68" height="28" rx="4"/><rect x="14" y="18" width="68" height="28" rx="4" stroke-dasharray="5 4"/><path d="M24 32h28"/><path class="a" d="m62 32 4 5 9-10"/>`,
	layout: "center",
	height: 280,
	options: {
		successText: { default: "Copied!", description: "Replaces the label for a moment. Empty leaves it as it is." },
		successDuration: { default: 2000, min: 200, max: 8000, step: 100, unit: "ms", live: true, description: "How long that lasts." },
	},
	attributes: {
		text: { default: "SAVE20", description: "What is copied." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<button type="button" data-component="ClipboardCopy" data-copy-text="{{text}}" {{options}}>
	<span class="stack-children">
		<!-- The two texts the label changes between. They keep the button as wide as the longer one. -->
		<span class="sizer" aria-hidden="true">{{text}}</span>
		<span class="sizer" aria-hidden="true">{{successText}}</span>
		<span data-ref="buttonText">{{text}}</span>
	</span>
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<rect x="9" y="9" width="13" height="13" rx="2" class="copy-icon"/>
		<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" class="copy-icon"/>
		<path d="M20 6L9 17l-5-5" class="check-icon"/>
	</svg>
</button>`,
};
