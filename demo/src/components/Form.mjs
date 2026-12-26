import { fakeServer } from "../parts.mjs";

export default {
	name: "Form",
	description: "Sends a form without leaving the page: with validation, fields that depend on others, a spinner, and a message at the end.",
	keywords: "contact ajax live validation error message email conditional fields",
	notes: [
		"A field is marked with `aria-invalid` once the visitor has left it with a mistake, and unmarked as soon as it is right. What a mistake is follows from attributes such as `required`, `type`, `pattern` and `minlength`.",
		"The message appears in the element whose `data-for` is the ID or the name of the field. It is the text in `data-error` of the field, or the one of the browser, which is in the language of the browser. Fields without such an element get the bubble of the browser when the form is sent.",
	],
	layout: "wide",
	height: 640,
	hint: "Nothing is sent: the preview answers itself after a second.",
	uses: ["UploadField"],
	options: {
		ajaxUrl: { default: "", description: "Where the form is sent to. Without it, the action of the form element." },
		action: { default: "", description: "Added to the data as action, which WordPress uses to find the right function." },
	},
	styles: {
		"--form-gap": { default: 1.25, min: 0.25, max: 3, step: 0.25, unit: "rem", description: "Space between the fields." },
	},
	presets: [
		{ name: "Works", options: { ajaxUrl: "/wp-admin/admin-ajax.php", action: "contact_form" } },
		{ name: "Server error", options: { ajaxUrl: "/wp-admin/admin-ajax.php?error", action: "contact_form" } },
	],
	html: `<div data-component="Form" {{options}}>
	<form data-ref="form" method="post">
		<div class="form-group">
			<label for="name">Name</label>
			<input type="text" id="name" name="name" autocomplete="name" required>
			<p class="form-message" data-ref="fieldMessage" data-for="name"></p>
		</div>
		<div class="form-group">
			<label for="email">Email</label>
			<input type="email" id="email" name="email" autocomplete="email" required data-error="Enter an address like ada@example.com">
			<p class="form-message" data-ref="fieldMessage" data-for="email"></p>
		</div>
		<label class="form-check">
			<input type="checkbox" name="callback" value="yes"> Call me back
		</label>
		<!-- Only shown, required and sent when the checkbox is ticked -->
		<div class="form-group" data-condition="callback:yes">
			<label for="phone">Phone</label>
			<input type="tel" id="phone" name="phone" autocomplete="tel" required>
			<p class="form-message" data-ref="fieldMessage" data-for="phone"></p>
		</div>
		<div class="form-group">
			<label for="message">Message</label>
			<textarea id="message" name="message" rows="3" required></textarea>
			<p class="form-message" data-ref="fieldMessage" data-for="message"></p>
		</div>
		<!-- Optional: a component of its own -->
		<div class="form-dropzone" data-component="UploadField">
			<input type="file" id="files" name="files[]" multiple>
			<label class="form-dropzone-label" for="files">Drop files here, or click to choose</label>
		</div>
		<button type="submit" class="btn" data-ref="submitBtn">Send</button>
	</form>
	<div class="form-success" data-ref="successMessage" role="status" hidden>Thank you. You will hear from us within two days.</div>
	<div class="form-error" data-ref="errorMessage" role="alert" hidden>That did not work. Please try again.</div>
</div>`,
	scripts: fakeServer,
};
