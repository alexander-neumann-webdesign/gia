class MultipleSelect extends gia.Component {
	constructor(element) {
		super(element);

		// Declaring defaults is what makes Gia read data-options.
		// Every option of multiple-select-vanilla can be set there, not only these.
		this.options = {
			placeholder: "",
			filter: false,
		};

		this.ms = null;
		this.multipleSelectFn = null;
	}

	get value() {
		return this.ms ? this.ms.getSelects() : [];
	}

	set value(v) {
		if (this.ms) {
			this.ms.setSelects(Array.isArray(v) ? v : [v]);
		}
	}

	async require() {
		try {
			await Promise.all([
				this.loadStyle('multiple-select-css'),
				this.loadScript('multiple-select-js', 'multipleSelect')
			]);
		} catch (error) {
			console.error("MultipleSelect: Failed to load multiple-select-vanilla.", error);
		}
	}

	mount() {
		if (typeof window.multipleSelect === 'undefined') {
			console.error("MultipleSelect: multipleSelect is not defined on window.");
			return;
		}

		this.ms = window.multipleSelect(this.element, this.options);
	}

	unmount() {
		if (this.ms) {
			this.ms.destroy();
			// The library leaves the original select hidden
			this.element.style.display = "";
			this.ms = null;
		}
	}
}

gia.register(MultipleSelect);
