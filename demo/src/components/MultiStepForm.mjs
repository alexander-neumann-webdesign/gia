import { fakeServer } from "../parts.mjs";

export default {
	name: "MultiStepForm",
	description: "Splits a form into steps. The next one opens once the fields before it are valid, and the Form component sends it.",
	icon: `<path class="a" d="M14 12h20" stroke-width="4"/><path d="M38 12h20M62 12h20" stroke-width="4"/><rect class="soft" x="14" y="22" width="68" height="9" rx="1.500"/><rect x="14" y="22" width="68" height="9" rx="1.500"/><rect x="14" y="36" width="68" height="9" rx="1.500"/><rect class="af" x="62" y="50" width="20" height="8" rx="1.500"/>`,
	layout: "wide",
	height: 440,
	hint: "Nothing is sent: the preview answers itself after a second.",
	uses: ["Form"],
	options: {
		scrollToTopOnStep: { default: true, live: true, description: "Scrolls back to the beginning of the form with every step. For long forms." },
	},
	presets: [{ name: "Default", options: { scrollToTopOnStep: false } }],
	html: `<div data-component="MultiStepForm" {{options}}>
	<!-- Refs inside of a nested component need the prefix "MultiStepForm:" -->
	<div data-component="Form" data-options='{"ajaxUrl":"/wp-admin/admin-ajax.php","action":"booking_form"}'>
		<div class="step-indicators">
			<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator">1. You</button>
			<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator">2. Trip</button>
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
					<label for="ms_date">Date</label>
					<input type="date" id="ms_date" name="ms_date">
				</div>
				<div class="form-group">
					<label for="ms_island">Island</label>
					<select id="ms_island" name="ms_island">
						<option>Norholm</option>
						<option>Little Skerry</option>
						<option>Tangen</option>
					</select>
				</div>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn">Previous</button>
					<button type="button" class="btn" data-ref="MultiStepForm:nextBtn">Next</button>
				</div>
			</div>
			<div data-ref="MultiStepForm:step" hidden>
				<label class="form-check">
					<input type="checkbox" name="ms_terms" required> I have read the conditions of carriage
				</label>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn">Previous</button>
					<button type="submit" class="btn" data-ref="submitBtn">Book</button>
				</div>
			</div>
		</form>
		<div class="form-success" data-ref="successMessage" role="status" hidden>Booked. The tickets are in your inbox.</div>
		<div class="form-error" data-ref="errorMessage" role="alert" hidden>That did not work. Please try again.</div>
	</div>
</div>`,
	scripts: fakeServer,
};
