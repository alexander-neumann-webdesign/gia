export default {
	name: "UploadField",
	description: "A field that files can be dropped onto. They are listed below each other, and each can be removed again before the form is sent.",
	keywords: "dropzone drag and drop files attachment",
	notes: [
		"Dropped files have to match the `accept` attribute too. The others are named in a message.",
	],
	layout: "wide",
	height: 380,
	hint: "Nothing is uploaded: the files stay in the field until a form is sent.",
	options: {
		addMoreFilesText: { default: "+ Add more files", description: "The button below the list." },
		removeFileText: { default: "🗑️", description: "The button next to every file. Its name for screen readers contains the name of the file." },
		wrongTypeText: { default: "This type of file is not accepted:", description: "Shown with the names of dropped files that accept doesn't allow." },
	},
	attributes: {
		accept: { default: "image/*,.pdf", description: "The types of files that can be chosen or dropped, like in every file input. Empty is all of them." },
	},
	styles: {
		"--dropzone-padding": { default: 2, min: 0.5, max: 8, step: 0.5, unit: "rem", description: "Space around the label." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<div class="form-dropzone" data-component="UploadField" {{options}}>
	<input type="file" id="files" name="files[]" accept="{{accept}}" multiple>
	<label class="form-dropzone-label" for="files">Drop files here, or click to choose</label>
</div>`,
};
