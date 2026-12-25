class ScrollEffect extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			threshold: 0.15, // Percentage of element that must be visible to trigger isInview (0 to 1)
			rootMargin: "0px",
			startFromTop: false, // If true, progress starts from 0 when element top hits viewport top
			cssVar: "--scroll-progress", // The CSS variable to update
			// The progress to stay at with prefers-reduced-motion, e.g. 0.5: as in the middle of the viewport.
			// null keeps it running, for progress bars and for content that can only be reached by scrolling.
			reducedMotionProgress: null,
		};

		this.currentScrollY = 0;
		this.isScrollBound = false;
		this.isProgressFixed = false; // With reducedMotionProgress and prefers-reduced-motion

		// Layout caching for performance
		this.cachedLayout = {
			elementTop: 0,
			elementHeight: 0,
			windowHeight: 0,
			totalDistance: 0,
			distanceOffset: 0,
			invTotalDistance: 0,
		};

		this.setState({
			isInview: false,
			isVisibleForProgress: false,
		});
	}

	mount() {
		// 1. Setup Intersection Observer for 'isInview' state (similar to Reveal.js)
		this.observeIntersection(this.element, this.handleIntersect, {
			threshold: this.options.threshold,
			rootMargin: this.options.rootMargin,
		});

		// 2. Setup Intersection Observer for scroll progress calculations
		// We use a 1px rootMargin so it triggers exactly when it enters/leaves viewport
		this.observeIntersection(this.element, this.handleProgressIntersect, {
			rootMargin: "1px 0px 1px 0px",
			threshold: 0,
		});

		// 3. Setup Resize Observer to recalculate layout dimensions
		this.observeResize(this.element, this.handleResize);
		// Content that changes its height above the element moves it as well
		this.observeResize(document.body, this.handleResize);

		if (this.options.reducedMotionProgress !== null) {
			// Calls handleReducedMotion() right away, and again when the setting changes
			this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);
		}

		// Initial value, also for elements that are not visible yet
		this.measure(this.cacheLayout);
		this.mutate(this.updateProgress);
	}

	handleReducedMotion(prefersReducedMotion) {
		this.isProgressFixed = prefersReducedMotion;

		if (prefersReducedMotion) {
			this.unbindScroll();
		} else {
			if (this.state.isVisibleForProgress) this.bindScroll();
			this.measure(this.cacheLayout);
		}
		this.mutate(this.updateProgress);
	}

	bindScroll() {
		if (this.isScrollBound || this.isProgressFixed) return;
		this.isScrollBound = true;
		this.observeScroll(this.handleScroll);
	}

	unbindScroll() {
		if (!this.isScrollBound) return;
		this.isScrollBound = false;
		this.unobserveScroll(this.handleScroll);
	}

	handleIntersect(entries) {
		const entry = entries[entries.length - 1];
		if (!entry) return;

		// Note: The `isInview` state will automatically be mapped to the `data-is-inview` attribute
		// by the BaseComponent's state-to-attribute mapping.
		this.setState({ isInview: entry.isIntersecting });
	}

	handleProgressIntersect(entries) {
		const entry = entries[entries.length - 1];
		if (!entry) return;

		this.setState({ isVisibleForProgress: entry.isIntersecting });

		if (entry.isIntersecting) {
			// Dynamically bind scroll listener only when visible to save resources
			this.bindScroll();
			this.measure(this.cacheLayout);
			this.mutate(this.updateProgress);
		} else {
			// Dynamically unbind scroll listener when out of view
			this.unbindScroll();
		}
	}

	handleResize() {
		if (!this.isScrollBound) return;

		// The layout is up to date inside a ResizeObserver callback, so reading it here is free. The write
		// waits for the microtask after it: by then every ScrollEffect on the page has read its position,
		// and the progress is still updated in this very frame.
		this.cacheLayout();
		queueMicrotask(this.updateProgress);
	}

	handleScroll(e) {
		// Execute synchronously to eliminate 1-frame latency.
		// Since updateProgress() only performs DOM writes and no reads, it's safe from Layout Thrashing
		this.currentScrollY = e.scroll;
		this.updateProgress();
	}

	cacheLayout() {
		const rect = this.element.getBoundingClientRect();

		// Read together with the rect: a position from an earlier scroll event may not match it
		const scroller = window.lenis?.rootElement || document.scrollingElement || document.documentElement;
		const scrollTop = (this.currentScrollY = scroller.scrollTop);

		this.cachedLayout.elementHeight = rect.height;
		this.cachedLayout.elementTop = rect.top + scrollTop;
		this.cachedLayout.windowHeight = window.innerHeight;

		// Pre-compute parallax distances here instead of in the RAF loop
		if (this.options.startFromTop) {
			// Starts when element is at top of screen
			this.cachedLayout.totalDistance = this.cachedLayout.elementHeight;
			this.cachedLayout.distanceOffset = 0;
		} else {
			// Starts when element enters from bottom, ends when leaves top
			this.cachedLayout.totalDistance = this.cachedLayout.windowHeight + this.cachedLayout.elementHeight;
			this.cachedLayout.distanceOffset = this.cachedLayout.windowHeight;
		}

		// Use multiplication instead of division in the render loop for faster CPU calculation
		this.cachedLayout.invTotalDistance = this.cachedLayout.totalDistance > 0 ? 1 / this.cachedLayout.totalDistance : 0;
	}

	updateProgress() {
		if (!this.element) return; // Destroyed in the meantime

		// Use the statically cached values to avoid conditional branching and math in the render loop
		const currentDistance = this.cachedLayout.distanceOffset - (this.cachedLayout.elementTop - this.currentScrollY);

		// Normalize progress from 0 (just entered) to 1 (just left)
		let progress = this.isProgressFixed ? this.options.reducedMotionProgress : currentDistance * this.cachedLayout.invTotalDistance;
		if (progress < 0) progress = 0;
		else if (progress > 1) progress = 1;

		// Bitwise truncation to 4 decimal places to prevent micro-stutters and allow caching
		const roundedProgress = (progress * 10000 | 0) / 10000;

		if (this._lastProgress !== roundedProgress) {
			this._lastProgress = roundedProgress;
			this.element.style.setProperty(this.options.cssVar, roundedProgress);
		}
	}
}

gia.register(ScrollEffect, { priority: 90 });
