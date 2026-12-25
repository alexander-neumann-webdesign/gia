class Header extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			scrollEvents: false,
			scrollThreshold: 50, // Distance over which to scrub
			scrubTransition: false,
			hideOnScroll: true,
			hideThreshold: 50, // Minimum scroll amount before hiding/showing
			showAtBottom: false,
		};

		this.lastScrollY = 0;
		this.currentScrollY = 0;
		this._maxScrollY = 0;

		this.setState({
			isHidden: false,
			isScrolled: false,
		});
	}

	mount() {
		if (this.options.scrollEvents) {
			// Precompute inverse threshold for faster math in render loop
			this._invScrollThreshold = 1 / this.options.scrollThreshold;

			// Observe layout shifts instead of polling documentHeight during scroll
			this.observeResize(document.body, this.handleBodyResize);
			this.observeWindowResize(this.handleBodyResize);
			this.handleBodyResize();

			this.observeScroll(this.handleScroll);

			// Initial check
			this.measure(() => {
				this.currentScrollY = window.scrollY || window.pageYOffset;
				this.mutate(() => {
					this.update();
				});
			});

			// Swup integration: reset header when navigating
			if (window.swup) {
				try {
					window.swup.hooks.on("page:view", this.handleSwupPageChange);
				} catch (e) {}
			}
		}
	}

	unmount() {
		if (this.options.scrollEvents) {
			this.unobserveResize(document.body, this.handleBodyResize);
			this.unobserveWindowResize(this.handleBodyResize);
			this.unobserveScroll(this.handleScroll);

			if (window.swup) {
				try {
					window.swup.hooks.off("page:view", this.handleSwupPageChange);
				} catch (e) {}
			}
		}
	}

	handleBodyResize() {
		// Cache expensive layout reads to keep them out of the 60fps scroll loop
		this.measure(this.cacheMaxScroll);
	}

	cacheMaxScroll() {
		// Lenis can be set up to scroll a wrapper instead of the window
		const page = document.documentElement;
		const scroller = window.lenis?.rootElement || page;
		this._maxScrollY = scroller.scrollHeight - (scroller === page ? window.innerHeight : scroller.clientHeight);
	}

	handleScroll(payload) {
		if (payload && typeof payload.scroll === "number") {
			this.currentScrollY = payload.scroll;
		} else {
			this.currentScrollY = window.scrollY || window.pageYOffset;
		}

		// Execute synchronously to eliminate 1-frame latency.
		// Modern browsers throttle scroll events natively to the display refresh rate.
		// DOM writes inside update() are batched by setState's internal rAF.
		this.update();
	}

	handleSwupPageChange() {
		// Reset state because Swup scrolls to top
		this.lastScrollY = 0;
		this.currentScrollY = 0;
		if (this.options.scrubTransition) {
			if (this._lastHeaderProgress !== 0) {
				this.mutate(() => {
					this.element.style.setProperty("--header-progress", "0");
				});
				this._lastHeaderProgress = 0;
			}
		}
		this.setState({
			isHidden: false,
			isScrolled: false,
		});

		// Refresh bounds since the page content just changed completely
		this.handleBodyResize();
	}

	update() {
		// iOS scrolls past both ends of the page and bounces back: that is no change of direction.
		// The page may also have become longer without a resize of the body.
		if (this.currentScrollY > this._maxScrollY) this.cacheMaxScroll();
		this.currentScrollY = Math.max(0, Math.min(this.currentScrollY, this._maxScrollY));

		const isScrolled = this.currentScrollY > 0;

		// Handle scrub transition manually via CSS custom property
		// to guarantee high performance updates (avoiding setState here)
		if (this.options.scrubTransition) {
			// Clamp progress between 0 and 1 using precomputed multiplier
			let progress = this.currentScrollY * this._invScrollThreshold;
			if (progress < 0) progress = 0;
			if (progress > 1) progress = 1;

			// Bitwise truncation to 4 decimal places for high performance caching
			const roundedProgress = (progress * 10000 | 0) / 10000;
			if (this._lastHeaderProgress !== roundedProgress) {
				this.element.style.setProperty("--header-progress", roundedProgress);
				this._lastHeaderProgress = roundedProgress;
			}
		}

		// Determine direction and hide
		let isHidden = this.state.isHidden;

		if (this.options.hideOnScroll) {
			if (this.currentScrollY > this.lastScrollY && this.currentScrollY > this.options.hideThreshold) {
				// Scrolling down past threshold
				isHidden = true;
			} else if (this.currentScrollY < this.lastScrollY) {
				// Scrolling up
				isHidden = false;
			}

			// Show at bottom if option is enabled
			if (this.options.showAtBottom && this.currentScrollY >= this._maxScrollY - 1) {
				isHidden = false;
			}
		} else {
			isHidden = false;
		}

		this.lastScrollY = this.currentScrollY;

		// Batch state update
		if (this.state.isScrolled !== isScrolled || this.state.isHidden !== isHidden) {
			this.setState({
				isScrolled,
				isHidden,
			});
		}
	}

	stateChange(stateChanges) {
		// Classes are now automatically mapped to data-is-hidden and data-is-scrolled by BaseComponent
	}
}

gia.register(Header);
