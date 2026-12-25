export default {
	name: "UploadField",
	description: "A field that files can be dropped onto. They are listed below each other, and each can be removed again before the form is sent.",
	icon: `<rect class="soft" x="16" y="10" width="64" height="44" rx="4"/><rect x="16" y="10" width="64" height="44" rx="4" stroke-dasharray="5 4"/><path class="a" d="M48 42V22m-8 8 8-8 8 8"/><path d="M36 46h24"/>`,
	layout: "wide",
	height: 380,
	hint: "Nothing is uploaded: the files stay in the field until a form is sent.",
	options: {
		addMoreFilesText: { default: "+ Add more files", description: "The button below the list." },
		removeFileText: { default: "🗑️", description: "The button next to every file. Its name for screen readers contains the name of the file." },
	},
	styles: {
		"--dropzone-padding": { default: 2, min: 0.5, max: 8, step: 0.5, unit: "rem", description: "Space around the label." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<div class="form-dropzone" data-component="UploadField" {{options}}>
	<input type="file" id="files" name="files[]" multiple>
	<label class="form-dropzone-label" for="files">Drop files here, or click to choose</label>
</div>`,
};
