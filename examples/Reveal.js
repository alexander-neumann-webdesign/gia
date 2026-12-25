class Reveal extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			threshold: 0.15, // Percentage of element that must be visible (0 to 1)
			rootMargin: "0px", // Margin around the root. Can have values similar to the CSS margin property
			once: true, // Whether to only trigger the reveal once
		};

		this.setState({
			isInview: false,
		});
	}

	mount() {
		// Calls handleReducedMotion() right away, and again when the setting changes
		this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);
	}

	handleReducedMotion(prefersReducedMotion) {
		if (prefersReducedMotion) {
			// Everything is there from the start, so nothing moves while scrolling
			this.unobserveIntersection(this.element, this.handleIntersect);
			this.setState({ isInview: true });
		} else if (!this.options.once || !this.state.isInview) {
			this.observeIntersection(this.element, this.handleIntersect, {
				threshold: this.options.threshold,
				rootMargin: this.options.rootMargin,
			});
		}
	}

	handleIntersect(entries) {
		const entry = entries[entries.length - 1];
		if (!entry) return;

		if (entry.isIntersecting) {
			this.setState({ isInview: true });

			if (this.options.once) {
				this.unobserveIntersection(this.element, this.handleIntersect);
			}
		} else if (!this.options.once) {
			this.setState({ isInview: false });
		}
	}

	unmount() { }

	stateChange(stateChanges) {
		// Classes are now automatically mapped to data-is-inview by BaseComponent
	}
}

gia.register(Reveal, { priority: 90 });
