<!-- Built by scripts/docs.mjs from demo/src/components/MultiStepForm.mjs and examples/MultiStepForm.php. Run `npm run build:docs` instead of editing it. -->

# MultiStepForm

Splits a form into steps. The next one opens once the fields before it are valid, and the Form component sends it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/MultiStepForm.html) · Files: [MultiStepForm.js](../../examples/MultiStepForm.js), [MultiStepForm.scss](../../examples/MultiStepForm.scss), [MultiStepForm.php](../../examples/MultiStepForm.php) · [How to use an example](readme.md#use-an-example)

**Needs** the example [Form](Form.md), for the markup below.

## Markup

```html
<div data-component="MultiStepForm" data-options='{"scrollToTopOnStep":false}'>
	<!-- Refs inside of a nested component need the prefix "MultiStepForm:" -->
	<div data-component="Form" data-options='{"ajaxUrl":"/wp-admin/admin-ajax.php","action":"project_form"}'>
		<div class="step-indicators">
			<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator">1. You</button>
			<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator">2. Project</button>
			<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator">3. Check</button>
		</div>
		<form data-ref="form" method="post">
			<div data-ref="MultiStepForm:step">
				<div class="form-group">
					<label for="ms_name">Name</label>
					<input type="text" id="ms_name" name="ms_name" autocomplete="name" required>
				</div>
				<div class="form-group">
					<label for="ms_email">Email</label>
					<input type="email" id="ms_email" name="ms_email" autocomplete="email" required>
				</div>
				<div class="step-buttons">
					<button type="button" class="btn" data-ref="MultiStepForm:nextBtn">Next</button>
				</div>
			</div>
			<div data-ref="MultiStepForm:step" hidden>
				<div class="form-group">
					<label for="ms_date">Start</label>
					<input type="date" id="ms_date" name="ms_date">
				</div>
				<div class="form-group">
					<label for="ms_type">Type</label>
					<select id="ms_type" name="ms_type">
						<option>Website</option>
						<option>Online shop</option>
						<option>Web app</option>
					</select>
				</div>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn">Previous</button>
					<button type="button" class="btn" data-ref="MultiStepForm:nextBtn">Next</button>
				</div>
			</div>
			<div data-ref="MultiStepForm:step" hidden>
				<label class="form-check">
					<input type="checkbox" name="ms_terms" required> I have read the privacy policy
				</label>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn">Previous</button>
					<button type="submit" class="btn" data-ref="submitBtn">Send</button>
				</div>
			</div>
		</form>
		<div class="form-success" data-ref="successMessage" role="status" hidden>Thank you. You will hear from us within two days.</div>
		<div class="form-error" data-ref="errorMessage" role="alert" hidden>That did not work. Please try again.</div>
	</div>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `scrollToTopOnStep` | boolean | `true` | Scrolls back to the beginning of the form with every step. For long forms. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-scroll-to-top-on-step`.

## WordPress

From the head of `examples/MultiStepForm.php`:

```text
Form in several steps. The nested Form sends it, see Form.php for the other half in functions.php.

get_template_part('template-parts/project-form');

Refs inside of a nested component need the prefix "MultiStepForm:". Without the nested Form, the
browser submits the form and the prefix can be left out.
```
