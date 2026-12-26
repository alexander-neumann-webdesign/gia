export default {
	name: "TextFit",
	description: "Makes a text exactly as wide as the element around it, at every size of the window.",
	keywords: "fit text to width headline responsive font size",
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
		text: { default: "Made to fit", description: "Try a longer one." },
	},
	presets: [{ name: "Default", options: { multiLine: false } }],
	html: `<div class="text-fit">
	<h2 data-component="TextFit" {{options}}>{{text}}</h2>
</div>`,
	css: `[data-preview] { grid-template-columns: 100%; }
.text-fit { width: 70%; min-width: 60px; max-width: 100%; padding: 0.5rem 0; outline: 1px dashed var(--color-muted); outline-offset: 0.5rem; resize: horizontal; overflow: hidden; }
.text-fit h2 { margin: 0; }`,
};
