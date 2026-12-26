<!-- Built by scripts/docs.mjs from demo/src/components/Form.mjs and examples/Form.php. Run `npm run build:docs` instead of editing it. -->

# Form

Sends a form without leaving the page: with validation, fields that depend on others, a spinner, and a message at the end.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Form.html) · Files: [Form.js](../../examples/Form.js), [Form.scss](../../examples/Form.scss), [Form.php](../../examples/Form.php) · [How to use an example](readme.md#use-an-example)

**Needs** the example [UploadField](UploadField.md), for the markup below.

- A field is marked with `aria-invalid` once the visitor has left it with a mistake, and unmarked as soon as it is right. What a mistake is follows from attributes such as `required`, `type`, `pattern` and `minlength`.
- The message appears in the element whose `data-for` is the ID or the name of the field. It is the text in `data-error` of the field, or the one of the browser, which is in the language of the browser. Fields without such an element get the bubble of the browser when the form is sent.

## Markup

```html
<div data-component="Form" data-options='{"ajaxUrl":"/wp-admin/admin-ajax.php","action":"contact_form"}'>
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
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `ajaxUrl` | string | `""` | Where the form is sent to. Without it, the action of the form element. |
| `action` | string | `""` | Added to the data as action, which WordPress uses to find the right function. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-ajax-url`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--form-gap` | `1.25rem` | Space between the fields. |

## Variants

**Server error**: `data-options='{"ajaxUrl":"/wp-admin/admin-ajax.php?error","action":"contact_form"}'`

## WordPress

From the head of `examples/Form.php`:

```text
Contact form that is sent without leaving the page

get_template_part('template-parts/contact-form');

The other half, for functions.php:

function contact_form() {
    check_ajax_referer('contact_form');
    $name = sanitize_text_field(wp_unslash($_POST['name'] ?? ''));
    $message = sanitize_textarea_field(wp_unslash($_POST['message'] ?? ''));
    $is_sent = wp_mail(get_option('admin_email'), "Message from $name", $message);
    $is_sent ? wp_send_json_success() : wp_send_json_error();
}
add_action('wp_ajax_contact_form', 'contact_form');
add_action('wp_ajax_nopriv_contact_form', 'contact_form');
```
