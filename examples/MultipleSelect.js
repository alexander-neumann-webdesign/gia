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

/*
========================================
EXPECTED HTML
========================================

<!-- Add the vendor script/styles to the page. The script is an ES module, so it needs type="module".
     Version 5 no longer sets the window.multipleSelect global that this component uses. -->
<link rel="stylesheet" id="multiple-select-css" data-href="https://unpkg.com/multiple-select-vanilla@4.4.1/dist/styles/css/multiple-select.css">
<script type="module" id="multiple-select-js" data-src="https://unpkg.com/multiple-select-vanilla@4.4.1/dist/browser/multiple-select.js"></script>

<label for="fruits">Favourite fruits</label>
<select id="fruits" multiple data-component="MultipleSelect" data-options='{"placeholder": "Choose some fruits", "filter": true, "width": 240}'>
  <option value="apple" selected>Apple</option>
  <option value="banana">Banana</option>
  <option value="cherry">Cherry</option>
  <option value="mango">Mango</option>
</select>
*/
