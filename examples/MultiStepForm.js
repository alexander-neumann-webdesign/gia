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

			if (this.ref.step.length > 0) {
				this.mutate(() => {
					this._updateStepUI(this.state.currentStep);
				});
			}

			// Re-evaluate validity when inputs change
			this.listen(this.formElement, 'change', this._updateIndicatorsState);
			this.listen(this.formElement, 'input', this._updateIndicatorsState);
			this.listen(this.formElement, 'reset', this.handleReset);

			this._updateIndicatorsState();
		} else {
			console.warn("MultiStepForm component: No form element found.");
		}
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
		this.measure(() => {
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
			if (!input.checkValidity()) {
				if (report) {
					input.reportValidity();
				}
				return false;
			}
		}
		return true;
	}

	_updateIndicatorsState() {
		const indicators = this.ref.stepIndicator;
		let canNavigate = true;
		const indicatorStates = [];

		for (let index = 0; index < indicators.length; index++) {
			if (index > 0 && !this._isStepValid(index - 1)) {
				canNavigate = false;
			}
			indicatorStates.push(canNavigate);
		}

		let allValid = true;
		if (this.submitBtn) {
			const steps = this.ref.step;
			for (let i = 0; i < steps.length; i++) {
				if (!this._isStepValid(i)) {
					allValid = false;
					break;
				}
			}
		}

		this.mutate(() => {
			for (let index = 0; index < indicators.length; index++) {
				const indicator = indicators[index];
				if (indicatorStates[index]) {
					indicator.classList.remove('is-disabled');
					if (indicator instanceof HTMLButtonElement) {
						indicator.disabled = false;
					}
				} else {
					indicator.classList.add('is-disabled');
					if (indicator instanceof HTMLButtonElement) {
						indicator.disabled = true;
					}
				}
			}

			if (this.submitBtn) {
				if (allValid) {
					this.submitBtn.disabled = false;
					this.submitBtn.classList.remove('is-disabled');
				} else {
					this.submitBtn.disabled = true;
					this.submitBtn.classList.add('is-disabled');
				}
			}
		});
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
		if (this.state.currentStep === nextStep) return;

		if (document.startViewTransition) {
			const { element } = this;
			this.mutate(() => {
				element.style.viewTransitionName = 'multi-step-form';
				
				this.measure(() => {
					const transition = document.startViewTransition(() => {
						this._isViewTransitioning = true;
						this.setState({ currentStep: nextStep });
						this._isViewTransitioning = false;
					});

					transition.ready.catch(() => {});
					transition.finished.catch(() => {
						// Ignore AbortError when transition is skipped
					}).finally(() => {
						gia.mutate(() => {
							element.style.viewTransitionName = '';
						});
					});
				});
			});
		} else {
			this.setState({ currentStep: nextStep });
		}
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
						this.formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
					}
				});
			}, 50);
		}
	}

	stateChange(stateChanges) {
		if ('currentStep' in stateChanges) {
			if (this._isViewTransitioning) {
				this._updateStepUI(stateChanges.currentStep);
			} else {
				this.mutate(() => {
					this._updateStepUI(stateChanges.currentStep);
				});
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
