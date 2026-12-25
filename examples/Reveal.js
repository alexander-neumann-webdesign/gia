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

/*
========================================
EXPECTED HTML
========================================

<noscript>
  <style>
	[data-component="Reveal"] {
	  opacity: 1 !important;
	  pointer-events: auto !important;
	  transform: translateY(0) !important;
	}
  </style>
</noscript>

<div data-component="Reveal" data-options='{"threshold": 0.2, "once": true}'>
  <h2>Fade me in</h2>
  <p>When I scroll into view.</p>
</div>

With prefers-reduced-motion data-is-inview is "true" from the start, for every Reveal on the page.

========================================
SUGGESTED SCSS
========================================

[data-component="Reveal"] {
  // Without the media query, the elements visible on page load would still move
  @media (prefers-reduced-motion: no-preference) {
	opacity: 0;
	pointer-events: none;
	transform: translateY(30px);
	transition: opacity 0.8s cubic-bezier(0.25, 1, 0.5, 1), transform 0.8s cubic-bezier(0.25, 1, 0.5, 1);
	will-change: opacity, transform;

	&[data-is-inview="true"] {
	  opacity: 1;
	  pointer-events: auto;
	  transform: translateY(0);
	}
  }
}
*/
