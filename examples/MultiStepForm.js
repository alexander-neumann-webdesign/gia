class MultiStepForm extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			scrollToTopOnStep: true,
		};

		this.ref = {
			form: null,
			step: [],
			nextBtn: [],
			prevBtn: [],
			stepIndicator: [],
			submitBtn: null,
		};

		this.setState({
			currentStep: 0,
		});

		this._updateIndicatorsState = this._updateIndicatorsState.bind(this);
	}



	mount() {
		if (this.element instanceof HTMLFormElement) {
			this.formElement = this.element;
		} else if (this.ref.form) {
			this.formElement = this.ref.form;
		} else {
			this.formElement = this.element.querySelector('form');
		}

		if (this.formElement) {
			// A nested Form component needs the submit button as its own ref, so fall back to the form's button
			this.submitBtn = this.ref.submitBtn || this.formElement.querySelector('[type="submit"]');

			this.listen(this.formElement, 'submit', this.handleSubmit);

			const nextBtns = this.ref.nextBtn;
			for (let i = 0; i < nextBtns.length; i++) {
				this.listen(nextBtns[i], 'click', this.handleNextStep);
			}

			const prevBtns = this.ref.prevBtn;
			for (let i = 0; i < prevBtns.length; i++) {
				this.listen(prevBtns[i], 'click', this.handlePrevStep);
			}

			const stepIndicators = this.ref.stepIndicator;
			for (let i = 0; i < stepIndicators.length; i++) {
				this.listen(stepIndicators[i], 'click', this.handleStepIndicatorClick);
			}

			// Re-evaluate validity when inputs change
			this.listen(this.formElement, 'change', this.handleInputChange);
			this.listen(this.formElement, 'input', this.handleInputChange);
			this.listen(this.formElement, 'reset', this.handleReset);

			this._updateIndicatorsState();
		} else {
			console.warn("MultiStepForm component: No form element found.");
		}
	}

	handleInputChange() {
		// Once every handler of the event has run: a nested Form may show or hide required fields
		this.mutate(this._updateIndicatorsState);
	}

	handleSubmit(event) {
		const steps = this.ref.step;
		if (steps.length > 0 && this.state.currentStep < steps.length - 1) {
			event.preventDefault();
			event.stopImmediatePropagation();
			this.handleNextStep(event);
			return;
		}
		// If on the last step, let the event pass through to the inner Form or native submit
	}

	// Also called when the nested Form resets after a successful submit
	handleReset() {
		// The fields are emptied after the event
		this.mutate(() => {
			this._updateIndicatorsState();
			this.setStep(0);
		});
	}

	_isStepValid(stepIndex, report = false) {
		const steps = this.ref.step;
		if (!steps || stepIndex < 0 || stepIndex >= steps.length) return true;

		const stepElement = steps[stepIndex];
		const inputsToValidate = stepElement.querySelectorAll('input, select, textarea');

		for (let i = 0; i < inputsToValidate.length; i++) {
			const input = inputsToValidate[i];
			// Not checkValidity(): it sends an "invalid" event for every field, with every key that is pressed
			if (input.willValidate && !input.validity.valid) {
				if (report) {
					input.reportValidity();
				}
				return false;
			}
		}
		return true;
	}

	_updateIndicatorsState() {
		const steps = this.ref.step;
		const indicators = this.ref.stepIndicator;

		// The steps after the first invalid one can't be reached
		let validCount = 0;
		while (validCount < steps.length && this._isStepValid(validCount)) validCount++;

		for (let index = 0; index < indicators.length; index++) {
			const indicator = indicators[index];
			const isDisabled = index > validCount;
			indicator.classList.toggle('is-disabled', isDisabled);
			if (indicator instanceof HTMLButtonElement) {
				indicator.disabled = isDisabled;
			}
		}

		if (this.submitBtn) {
			const isDisabled = validCount < steps.length;
			this.submitBtn.disabled = isDisabled;
			this.submitBtn.classList.toggle('is-disabled', isDisabled);
		}
	}

	handleStepIndicatorClick(event) {
		event.preventDefault();
		if (!event.currentTarget.disabled && !event.currentTarget.classList.contains('is-disabled')) {
			const index = this.ref.stepIndicator.indexOf(event.currentTarget);
			this.setStep(index);
		}
	}

	handleNextStep(event) {
		event.preventDefault();

		const steps = this.ref.step;
		if (!steps.length || this.state.currentStep >= steps.length - 1) return;

		if (this._isStepValid(this.state.currentStep, true)) {
			this.setStep(this.state.currentStep + 1);
		}
	}

	handlePrevStep(event) {
		event.preventDefault();
		if (this.state.currentStep > 0) {
			this.setStep(this.state.currentStep - 1);
		}
	}

	setStep(nextStep) {
		this.setState({ currentStep: nextStep });
	}

	_animateStepChange() {
		const { element } = this;
		element.style.viewTransitionName = 'multi-step-form';

		const transition = document.startViewTransition(() => {
			// The change itself has to be in here, a setState() would only be applied after the transition has
			// taken its snapshot. The step may have changed again since.
			if (this.isMounted) this._updateStepUI(this.state.currentStep);
		});
		this._transition = transition;

		transition.ready.catch(() => {});
		transition.finished.catch(() => {
			// Ignore AbortError when transition is skipped
		}).finally(() => {
			// The name still is in use if the next transition has already started
			if (this._transition === transition) element.style.viewTransitionName = '';
		});
	}

	_updateStepUI(currentStep) {
		const steps = this.ref.step;
		if (!steps || steps.length === 0) return;

		for (let i = 0; i < steps.length; i++) {
			steps[i].hidden = i !== currentStep;
		}

		const indicators = this.ref.stepIndicator;
		for (let i = 0; i < indicators.length; i++) {
			const indicator = indicators[i];
			if (i === currentStep) {
				indicator.setAttribute('aria-current', 'step');
				indicator.classList.add('is-active');
			} else {
				indicator.removeAttribute('aria-current');
				indicator.classList.remove('is-active');
			}
		}

		if (this.submitBtn) {
			this.submitBtn.hidden = currentStep !== steps.length - 1;
		}

		if (this.options.scrollToTopOnStep && currentStep > 0) {
			window.setTimeout(() => {
				this.mutate(() => {
					if (this.formElement) {
						const { matches: prefersReducedMotion } = window.matchMedia('(prefers-reduced-motion: reduce)');
						this.formElement.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
					}
				});
			}, 50);
		}
	}

	stateChange(stateChanges) {
		if ('currentStep' in stateChanges) {
			const isFirst = !this._hasStep;
			this._hasStep = true;

			if (isFirst || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				this._updateStepUI(stateChanges.currentStep);
			} else {
				this._animateStepChange();
			}
		}
	}
}

gia.register(MultiStepForm);

/*
========================================
EXPECTED HTML
========================================

<!-- Refs inside of a nested component need the "MultiStepForm:" prefix. Without the nested Form
     (the form is then submitted natively) it can be left out. -->
<div data-component="MultiStepForm">
  <div data-component="Form" data-options='{"ajaxUrl": "/wp-admin/admin-ajax.php", "action": "my_contact_form"}'>
    <button type="button" data-ref="MultiStepForm:stepIndicator">Step 1</button>
    <button type="button" data-ref="MultiStepForm:stepIndicator">Step 2</button>

    <form data-ref="form" method="POST">
      <div data-ref="MultiStepForm:step">
        <label for="name">Name</label>
        <input type="text" id="name" name="name" required />
        <button type="button" data-ref="MultiStepForm:nextBtn">Next</button>
      </div>
      <div data-ref="MultiStepForm:step" hidden>
        <label for="city">City</label>
        <input type="text" id="city" name="city" />
        <button type="button" data-ref="MultiStepForm:prevBtn">Previous</button>
        <button type="submit" data-ref="submitBtn">Send</button>
      </div>
    </form>

    <div data-ref="successMessage" hidden role="status">Thank you for your message.</div>
    <div data-ref="errorMessage" hidden role="alert">Please try again later.</div>
  </div>
</div>
*/
