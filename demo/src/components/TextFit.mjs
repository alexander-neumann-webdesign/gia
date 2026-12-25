export default {
	name: "TextFit",
	description: "Makes a text exactly as wide as the element around it, at every size of the window.",
	icon: `<path class="soft" d="M14 10h68v32H14z"/><path d="M14 10h68v32H14z" stroke-dasharray="4 4"/><path d="m18 38 11-24 11 24m-18-8h14M46 38l11-24 11 24m-18-8h14M78 14v24" stroke-width="3"/><path class="a" d="M14 52h68M18 48l-4 4 4 4M78 48l4 4-4 4"/>`,
	layout: "center",
	height: 340,
	hint: "Drag the lower right corner of the dashed box.",
	library: "fitty",
	assets: [{ type: "script", id: "fitty-js", url: "https://unpkg.com/fitty@2.4.2/dist/fitty.min.js" }],
	options: {
		minSize: { default: 16, min: 4, max: 200, step: 1, unit: "px", description: "It never gets smaller." },
		maxSize: { default: 512, min: 10, max: 512, step: 2, unit: "px", description: "It never gets larger." },
		multiLine: { default: true, description: "Lets the text wrap once it has reached minSize. Off keeps it in one line." },
	},
	attributes: {
		text: { default: "Out to sea", description: "Try a longer one." },
	},
	presets: [{ name: "Default", options: { multiLine: false } }],
	html: `<div class="text-fit">
	<h2 data-component="TextFit" {{options}}>{{text}}</h2>
</div>`,
	css: `[data-preview] { grid-template-columns: 100%; }
.text-fit { width: 70%; min-width: 60px; max-width: 100%; padding: 0.5rem 0; outline: 1px dashed var(--color-muted); outline-offset: 0.5rem; resize: horizontal; overflow: hidden; }
.text-fit h2 { margin: 0; }`,
};
