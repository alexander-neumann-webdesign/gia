class RangeSlider extends gia.Component {
    constructor(element) {
        super(element);

        this.ref = {
            slider: null,
            inputs: []
        };

        this.options = {
            start: [0, 100],
            connect: true,
            range: {
                'min': 0,
                'max': 100
            },
            step: 1,
            tooltips: true
        };

        this.sliderInstance = null;
    }

    async require() {
        if (typeof window.noUiSlider === "undefined") {
            await Promise.all([
                this.loadScript("nouislider-js", "noUiSlider"),
                this.loadStyle("nouislider-css")
            ]);
        }
    }

    mount() {
        if (!window.noUiSlider) {
            console.error("RangeSlider: noUiSlider is not loaded.");
            return;
        }

        const sliderElement = this.ref.slider || this.element;

        if (this.ref.inputs.length === 0) {
            this.ref.inputs = Array.from(this.element.querySelectorAll('input'));
        }

        // As many decimal places as the step has, instead of always two ("20.00")
        const [, decimals = ""] = String(this.options.step).split(".");
        const format = { to: (value) => value.toFixed(decimals.length), from: Number };

        // Screen readers announce each handle with the name of its input
        const { inputs } = this.ref;
        const handleAttributes = inputs.map((input) => ({
            'aria-label': input.getAttribute('aria-label') || input.labels?.[0]?.textContent.trim() || input.name,
        }));
        const hasInputForEveryHandle = inputs.length === [].concat(this.options.start).length;

        this.sliderInstance = window.noUiSlider.create(sliderElement, {
            format,
            ...(hasInputForEveryHandle && { handleAttributes }),
            ...this.options,
        });

        // Sync slider changes to inputs
        if (this.ref.inputs.length > 0) {
            const changedInputs = new Set();

            this.sliderInstance.on('update', (values, handle) => {
                const input = this.ref?.inputs[handle];
                if (input && parseFloat(input.value) !== parseFloat(values[handle])) {
                    input.value = values[handle];
                    changedInputs.add(input);

                    // Dispatch events so other components (like Form) can react
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });

            // Like a native range input: "input" while the handle moves, "change" once it is released
            const dispatchChange = () => {
                for (const input of changedInputs) {
                    changedInputs.delete(input);
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            };
            this.sliderInstance.on('set', dispatchChange);
            dispatchChange(); // The start values may already have changed the inputs

            // Sync input changes to slider
            for (let i = 0; i < this.ref.inputs.length; i++) {
                this.listen(this.ref.inputs[i], 'change', this.handleInputChange);
            }
        }
    }

    handleInputChange(event) {
        const input = event.target;
        const index = this.ref.inputs.indexOf(input);
        if (index > -1 && this.sliderInstance) {
            const currentSliderValues = this.sliderInstance.get();
            const currentHandleValue = Array.isArray(currentSliderValues) ? currentSliderValues[index] : currentSliderValues;

            if (parseFloat(currentHandleValue) !== parseFloat(input.value)) {
                const values = [];
                values[index] = input.value;
                this.sliderInstance.set(values);
            }
        }
    }

    unmount() {
        if (this.sliderInstance) {
            this.sliderInstance.destroy();
            this.sliderInstance = null;
        }
    }
}

gia.register(RangeSlider);
