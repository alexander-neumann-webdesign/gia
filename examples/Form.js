class Form extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			ajaxUrl: '', // URL to send the AJAX request to, often provided by WordPress (e.g., via wp_localize_script or data attribute)
			action: '', // Optional: action parameter for WordPress AJAX (e.g., 'submit_contact_form')
		};

		this.ref = {
			form: null, // The actual <form> element, if the component is a wrapper, or it could be the component element itself
			submitBtn: null,
			successMessage: null,
			errorMessage: null,
			fieldMessage: [], // Optional: an empty element per field, which names the field in data-for
			requiredInputs: [],
			conditions: [],
		};

		this.setState({
			isSubmitting: false,
			isSuccess: false,
			isError: false,
			requiredInputsFilled: false,
		});

		this.spinnerAnimation = null;
		this.editedInputs = new WeakSet(); // Fields the user has typed something into
		this.touchedInputs = new WeakSet(); // Fields they have left after that, or tried to submit
		this.markedInputs = new WeakSet(); // Fields that are marked as invalid at the moment
		this.isPressed = false; // Between pressing and releasing the mouse button
		this.isUpdateDue = false;
	}

	mount() {
		// If the component is attached to the <form> itself
		if (this.element instanceof HTMLFormElement) {
			this.formElement = this.element;
		} else if (this.ref.form) {
			this.formElement = this.ref.form;
		} else {
			this.formElement = this.element.querySelector('form');
		}

		// Accessibility: Enhance form feedback with live region roles
		this.mutate(() => {
			if (this.ref.successMessage && !this.ref.successMessage.hasAttribute('role')) {
				this.ref.successMessage.setAttribute('role', 'status');
			}
			if (this.ref.errorMessage && !this.ref.errorMessage.hasAttribute('role')) {
				this.ref.errorMessage.setAttribute('role', 'alert');
			}
			// Tells screen readers about a mistake once the user has left the field
			for (let i = 0; i < this.ref.fieldMessage.length; i++) {
				this.ref.fieldMessage[i].setAttribute('aria-live', 'polite');
			}
		});

		if (this.formElement) {
			this.listen(this.formElement, 'submit', this.handleSubmit);
			this.listen(this.formElement, 'change', this.handleInputChange);
			this.listen(this.formElement, 'input', this.handleInputChange);
			this.listen(this.formElement, 'focusout', this.handleInputChange);
			this.listen(document, 'pointerdown', this.handlePress, { capture: true, passive: true });
			this.listen(document, 'pointerup', this.handleRelease, { capture: true, passive: true });
			this.listen(document, 'pointercancel', this.handleRelease, { capture: true, passive: true });
			// The browser sends it to every invalid field instead of a submit event. It doesn't bubble.
			this.listen(this.formElement, 'invalid', this.handleInvalid, { capture: true });

			this.ref.requiredInputs = this.formElement.querySelectorAll('[required]');

			// The fields are emptied after the event
			this.listen(this.formElement, 'reset', () => this.mutate(this.handleReset));

			this.ref.conditions = this.formElement.querySelectorAll('[data-condition]');
			this.evaluateConditions();
			this._updateFields();
		} else {
			console.warn("Form component: No form element found.");
		}

		this.mutate(() => {
			this.element.classList.add('initialized');
		});
	}

	handleReset() {
		this.editedInputs = new WeakSet();
		this.touchedInputs = new WeakSet();
		this.evaluateConditions();
		this._updateFields();
	}

	evaluateConditions() {
		if (!this.ref.conditions || this.ref.conditions.length === 0) return;

		let formData = new FormData(this.formElement);

		const toShow = [];
		const toHide = [];

		for (let i = 0; i < this.ref.conditions.length; i++) {
			const el = this.ref.conditions[i];
			const conditionString = el.getAttribute('data-condition');
			if (!conditionString) continue;

			const conditionMet = this._checkCondition(conditionString, formData);

			if (conditionMet) {
				toShow.push(el);
			} else {
				toHide.push(el);
			}
		}

		// Right away: required fields that are hidden now must not count as missing anymore
		for (let i = 0; i < toShow.length; i++) {
			this._showConditionElement(toShow[i]);
		}
		for (let i = 0; i < toHide.length; i++) {
			this._hideConditionElement(toHide[i]);
		}
	}

	_checkCondition(conditionString, formData) {
		// Support "fieldName:expectedValue" format
		const parts = conditionString.split(':');
		const fieldName = parts[0];
		const expectedValue = parts.length > 1 ? parts.slice(1).join(':') : undefined;

		const actualValues = formData.getAll(fieldName);

		if (expectedValue !== undefined) {
			return actualValues.includes(expectedValue);
		} else {
			// If no expected value is specified, just check if the field has ANY value
			return actualValues.some(val => val !== "");
		}
	}

	_showConditionElement(el) {
		el.hidden = false;
		const inputs = el.querySelectorAll('input, select, textarea');
		for (let i = 0; i < inputs.length; i++) {
			const input = inputs[i];
			if (input.hasAttribute('data-disabled-by-condition')) {
				input.disabled = false;
				input.removeAttribute('data-disabled-by-condition');
			}
		}
	}

	_hideConditionElement(el) {
		el.hidden = true;
		const inputs = el.querySelectorAll('input, select, textarea');
		for (let i = 0; i < inputs.length; i++) {
			const input = inputs[i];
			if (!input.disabled) {
				input.disabled = true;
				input.setAttribute('data-disabled-by-condition', 'true');
			}
		}
	}

	handleInputChange({ type, target }) {
		if (type === 'input') this.editedInputs.add(target);
		// Without "change", the field is the same as before, but may have been filled in and emptied again
		else if (type === 'change' || this.editedInputs.has(target)) this.touchedInputs.add(target);
		else return;

		this.evaluateConditions();
		if (this.isPressed) this.isUpdateDue = true;
		else this._updateFields(type === 'input');
	}

	/**
	 * The mouse button leaves a field when it is pressed, but the click comes when it is released. A message that
	 * appears in between would move the submit button away from the mouse, and the click would be lost.
	 */
	handlePress() {
		this.isPressed = true;
	}

	handleRelease() {
		this.isPressed = false;
		if (!this.isUpdateDue) return;
		this.isUpdateDue = false;
		// After the click, which follows right away
		setTimeout(() => {
			if (this.isMounted) this._updateFields();
		});
	}

	handleInvalid(event) {
		const { target } = event;
		this.touchedInputs.add(target);
		this._updateFields();

		// Without a message in the page, the browser shows its own and moves the focus
		const first = [...this.formElement.elements].find(this._isInvalid);
		if (!first || !this._getMessage(first)) return;
		event.preventDefault();
		if (target === first) target.focus();
	}

	_isInvalid(field) {
		return field.willValidate && !field.validity.valid;
	}

	/** The element for the message of a field. `data-for` is the ID or the name of the field. */
	_getMessage({ id, name }) {
		return this.ref.fieldMessage.find(({ dataset }) => dataset.for && (dataset.for === id || dataset.for === name));
	}

	/** Marks the fields with a mistake, but only those the user has been to. */
	_updateFields(isTyping = false) {
		this._updateRequiredInputs();

		const groups = new Set();
		const { elements } = this.formElement;
		for (let i = 0; i < elements.length; i++) {
			const field = elements[i];

			// All radio buttons of a group share a message, which belongs to the first one
			const isInGroup = field.type === 'radio' && groups.has(field.name);
			if (field.type === 'radio') groups.add(field.name);

			// What the server has marked stays until the user changes it. And while they are still typing,
			// everything looks like a mistake: until they leave the field, marks only disappear.
			const isMarked = this.markedInputs.has(field);
			if (!isMarked && (isTyping || !this.touchedInputs.has(field))) continue;

			const isInvalid = this.touchedInputs.has(field) && this._isInvalid(field);
			if (isInvalid) {
				this.markedInputs.add(field);
				field.setAttribute('aria-invalid', 'true');
			} else {
				this.markedInputs.delete(field);
				field.removeAttribute('aria-invalid');
			}

			// The reason may change with every key, and screen readers would read all of them
			const message = !isInGroup && !(isTyping && isInvalid) && this._getMessage(field);
			if (message) this._showFieldMessage(message, field, isInvalid);
		}
	}

	_showFieldMessage(message, field, isInvalid) {
		const text = isInvalid ? field.dataset.error || field.validationMessage : '';
		if (message.textContent !== text) message.textContent = text;

		// Next to the descriptions that the field already has
		message.id ||= `${field.id || field.name}-message`;
		const ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== message.id);
		if (isInvalid) ids.push(message.id);
		if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
		else field.removeAttribute('aria-describedby');
	}

	_updateRequiredInputs() {
		let requiredInputMissing = false;

		for (let i = 0; i < this.ref.requiredInputs.length; i++) {
			const input = this.ref.requiredInputs[i];
			// Also right for checkboxes and radio buttons, and false for disabled fields
			const missing = input.validity.valueMissing;
			if (missing) requiredInputMissing = true;

			input.classList.toggle("input-missing", missing);
		}

		this.setState({
			requiredInputsFilled: !requiredInputMissing,
		});
	}

	async handleSubmit(event) {
		event.preventDefault();

		if (this.state.isSubmitting) return;

		// Only with novalidate: otherwise the browser has already done it. Sends "invalid" events, like the browser.
		if (!this.formElement.reportValidity()) return;

		this.setState({
			isSubmitting: true,
			isSuccess: false,
			isError: false
		});

		const data = this._prepareFormData();
		const url = this.options.ajaxUrl || this.formElement.getAttribute('action');

		if (!url) {
			console.error("Form component: No AJAX URL provided.");
			this.setState({ isSubmitting: false, isError: true });
			return;
		}

		try {
			await this._submitRequest(url, data);

			this.setState({ isSubmitting: false, isSuccess: true });
			this.mutate(() => {
				this.formElement.reset();
			});

		} catch (error) {
			console.error("Form component error:", error);
			this.setState({ isSubmitting: false, isError: true });
		}
	}

	_prepareFormData() {
		let rawData = new FormData(this.formElement);
		let data = new FormData();

		this._normalizeFormData(rawData, data);
		this._detectNameAndEmail(data);

		if (this.options.action) {
			data.append('action', this.options.action);
		}

		return data;
	}

	async _submitRequest(url, data) {
		let method = (this.formElement.getAttribute('method') || 'POST').toUpperCase();
		if (method !== 'POST') {
			console.warn("Form component: Forcing method to POST for AJAX submission.");
			method = 'POST';
		}

		const response = await fetch(url, {
			method: method,
			body: data,
			headers: {
				'Accept': 'application/json',
				'Cache-Control': 'no-cache'
			}
		});

		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`);
		}

		const result = await response.json();

		if (result.success === false) {
			throw new Error(result.data || "Form submission failed");
		}

		return result;
	}

	_normalizeFormData(rawData, data) {
		// 1. Automatically fix duplicate field names
		let uniqueKeys = [...new Set(rawData.keys())];

		for (let i = 0; i < uniqueKeys.length; i++) {
			const key = uniqueKeys[i];
			let values = rawData.getAll(key);

			if (values.length > 1 && !key.endsWith("[]")) {
				for (let j = 0; j < values.length; j++) {
					data.append(key + "[]", values[j]);
				}
			} else {
				for (let j = 0; j < values.length; j++) {
					data.append(key, values[j]);
				}
			}
		}
	}

	_detectNameAndEmail(data) {
		// 2. Smart Detection Logic for Name and Email
		const detectedName = this._detectName();
		const detectedEmail = this._detectEmail();

		if (detectedName) data.append("detected-name", detectedName);
		if (detectedEmail) data.append("detected-email", detectedEmail);
	}

	_detectName() {
		const nameInput = this.formElement.querySelector('[autocomplete="name"]');
		if (nameInput && nameInput.value.trim() !== "") {
			return nameInput.value;
		}
		const givenNameInput = this.formElement.querySelector('[autocomplete="given-name"]');
		const familyNameInput = this.formElement.querySelector('[autocomplete="family-name"]');
		let parts = [];
		if (givenNameInput && givenNameInput.value) parts.push(givenNameInput.value);
		if (familyNameInput && familyNameInput.value) parts.push(familyNameInput.value);
		if (parts.length > 0) return parts.join(" ");
		return "";
	}

	_detectEmail() {
		const emailInput = this.formElement.querySelector('[autocomplete="email"]');
		if (emailInput && emailInput.value.trim() !== "") {
			return emailInput.value;
		}
		const fallbackEmail = this.formElement.querySelector('input[type="email"], input[name*="email" i], input[name*="e-mail" i]');
		if (fallbackEmail && fallbackEmail.value) {
			return fallbackEmail.value;
		}
		return "";
	}

	_updateSubmittingUI(isSubmitting) {
		if (this.ref.submitBtn) {
			this.ref.submitBtn.disabled = isSubmitting;
			if (isSubmitting) {
				this.ref.submitBtn.setAttribute('aria-busy', 'true');
				this._addSpinner(this.ref.submitBtn);
			} else {
				this.ref.submitBtn.removeAttribute('aria-busy');
				this._removeSpinner(this.ref.submitBtn);
			}
		}

		if (this.formElement) {
			this.formElement.classList.toggle('is-submitting', isSubmitting);
		}
	}

	_addSpinner(btn) {
		// Inject spinner SVG
		btn.insertAdjacentHTML('afterbegin', `
			<svg class="form-spinner-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin-right: 0.5rem; vertical-align: middle;">
				<line x1="12" y1="2" x2="12" y2="6"></line>
				<line x1="12" y1="18" x2="12" y2="22"></line>
				<line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
				<line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
				<line x1="2" y1="12" x2="6" y2="12"></line>
				<line x1="18" y1="12" x2="22" y2="12"></line>
				<line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
				<line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
			</svg>
		`);

		// Animate spinner
		const spinnerIcon = btn.querySelector('.form-spinner-icon');
		if (spinnerIcon && typeof spinnerIcon.animate === 'function') {
			this.spinnerAnimation = spinnerIcon.animate([
				{ transform: 'rotate(0deg)' },
				{ transform: 'rotate(360deg)' }
			], {
				duration: 1000,
				iterations: Infinity,
				easing: 'linear'
			});
		}
	}

	_removeSpinner(btn) {
		// Restore original HTML
		if (this.spinnerAnimation) {
			this.spinnerAnimation.cancel();
			this.spinnerAnimation = null;
		}
		const spinnerIcon = btn.querySelector('.form-spinner-icon');
		if (spinnerIcon) {
			spinnerIcon.remove();
		}
	}

	_showMessage(element, isVisible) {
		if (element) {
			element.hidden = !isVisible;
			if (isVisible) {
				window.setTimeout(() => {
					this.mutate(() => {
						const { matches: prefersReducedMotion } = window.matchMedia("(prefers-reduced-motion: reduce)");
						element.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
					});
				}, 300);
			}
		}
	}

	stateChange(stateChanges) {
		if ('isSubmitting' in stateChanges) {
			this._updateSubmittingUI(stateChanges.isSubmitting);
		}

		if ('isSuccess' in stateChanges) {
			this._showMessage(this.ref.successMessage, stateChanges.isSuccess);
		}

		if ('isError' in stateChanges) {
			this._showMessage(this.ref.errorMessage, stateChanges.isError);
		}
	}
}

gia.register(Form);
