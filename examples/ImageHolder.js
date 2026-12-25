class ImageHolder extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			parallaxSpeed: 0.3,
			parallaxDirection: "vertical",
			parallaxCssVar: false,
			startFromTop: false,
		};

		this.ref = {
			img: null,
		};

		// Scroll positions between which the element moves through the viewport, in pixels
		this.scrollRange = { start: 0, end: 1 };
		this.currentScrollY = 0;
		this.hasParallax = false; // Not with a parallaxSpeed of 0 or prefers-reduced-motion
		this.isParallaxActive = false; // Only while the element is within one screen of the viewport
		this.isScrollBound = false;
		this.animation = null; // Drives the parallax where the browser supports scroll timelines

		// Initialize state
		this.setState({
			isNear: false,
			isVisible: false,
			isLoaded: false,
		});
	}

	mount() {
		if (!this.ref.img) {
			this.ref.img = this.element.querySelector("img");
		}

		if (!this.ref.img) return;

		// Force async decoding to prevent main thread hitches when images load during scroll
		this.ref.img.setAttribute("decoding", "async");

		if (this.ref.img.complete) {
			this.triggerLoad();
		} else {
			// gia binds component methods, so .bind(this) is unnecessary, and this.listen()
			// removes the listener when the component is destroyed
			this.listen(this.ref.img, "load", this.handleLoad);
		}

		if (this.options.parallaxSpeed !== 0) {
			// Calls handleReducedMotion() right away, and again when the setting changes
			this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);
		}

		this.initObservers();
	}

	handleReducedMotion(prefersReducedMotion) {
		if (!prefersReducedMotion) {
			this.initParallax();
			if (this.state.isNear) this.startParallax();
		} else if (this.hasParallax) {
			this.removeParallax();
		} else if (this.options.parallaxCssVar) {
			this.mutate(this.centerParallax);
		}
	}

	initObservers() {
		// Pre-warm observer for GPU texture upload (will-change)
		// This applies will-change 1 screen early to prevent GPU upload stutters on entry
		this.observeIntersection(this.element, this.handleNear, {
			rootMargin: "100% 0px 100% 0px",
			threshold: 0,
		});

		// Setup Intersection Observer for 'visible' class
		this.observeIntersection(this.element, this.handleIntersect, {
			rootMargin: "1px 0px 1px 0px",
			threshold: 0,
		});

		// Setup Resize Observer for 'sizes' attribute
		this.observeResize(this.element, this.handleResize);
	}

	initParallax() {
		this.hasParallax = true;
		const speed = this.options.parallaxSpeed;

		// The image moves from -maxOffset to +maxOffset, in percent of its own size
		this.maxOffset = (speed / (1 + Math.abs(speed))) * 50;
		this.isHorizontal = this.options.parallaxDirection === "horizontal";
		this.headerElement = document.querySelector("header#main-header");

		// Calculate exactly the extra space needed to cover the parallax translation.
		// A parallaxSpeed of 0.2 means the image covers an extra 20% of the container.
		const extraSpacePercent = Math.abs(speed) * 100;

		this.mutate(() => {
			if (!this.hasParallax) return;
			const { style } = this.ref.img;
			style[this.isHorizontal ? "width" : "height"] = `calc(100% + ${extraSpacePercent}%)`;
			style[this.isHorizontal ? "left" : "top"] = `-${extraSpacePercent / 2}%`;
		});

		// Catches layout shifts anywhere on the page
		this.observeResize(document.body, this.handleBodyResize);
		// Also listen to global programmatic resize events (e.g., from Accordion.js)
		this.windowWidth = window.innerWidth;
		this.stopResizeListener = this.listen(window, "resize", this.handleWindowResize);
	}

	/** Shows the image without parallax: still, centered and exactly as large as the element. */
	removeParallax() {
		this.stopParallax();
		this.hasParallax = false;
		this.unobserveResize(document.body, this.handleBodyResize);
		this.stopResizeListener();

		this.mutate(() => {
			if (this.hasParallax) return;
			const { style } = this.ref.img;
			style[this.isHorizontal ? "width" : "height"] = "";
			style[this.isHorizontal ? "left" : "top"] = "";
			style.transform = "";
			this._lastOffsetPercent = null;
			if (this.options.parallaxCssVar) this.centerParallax();
		});
	}

	/** With parallaxCssVar: the value in the middle of the viewport, where nothing is moved. */
	centerParallax() {
		this._lastParallaxProgress = null;
		this.element.style.setProperty("--parallax-scroll-progress", 0.5);
	}

	handleBodyResize() {
		if (!this.isParallaxActive) return;

		// The layout is up to date inside a ResizeObserver callback, so reading it here is free. The write
		// waits for the microtask after it: by then every ImageHolder on the page has read its position,
		// and the image still moves in this very frame.
		this.cacheLayout();
		queueMicrotask(this.renderParallax);
	}

	handleWindowResize(e) {
		// If it's a native resize but the width didn't change, it's just the mobile URL bar
		// hiding/showing. We explicitly ignore these to prevent the parallax math from jumping!
		const { innerWidth } = window;
		if (e.isTrusted && this.windowWidth === innerWidth) return;

		this.windowWidth = innerWidth;
		this.refreshParallax();
	}

	unmount() {
		clearTimeout(this._resizeTimer);
		this.stopParallax();
	}

	/** Reads the layout and moves the image in the next frame, all reads on the page before all writes. */
	refreshParallax() {
		if (!this.isParallaxActive) return;
		this.measure(this.cacheLayout);
		this.mutate(this.renderParallax);
	}

	startParallax() {
		if (this.isParallaxActive) return;
		this.isParallaxActive = true;
		this.refreshParallax();
	}

	stopParallax() {
		if (!this.isParallaxActive) return;
		this.isParallaxActive = false;

		if (this.isScrollBound) {
			this.isScrollBound = false;
			this.unobserveScroll(this.handleScroll);
		}
		if (this.animation) {
			// Keep the image where it is. The progress is null if the page is too short to scroll.
			const { progress } = this.animation.effect.getComputedTiming();
			if (progress !== null) this.setOffset(progress);
			this.animation.cancel();
			this.animation = null;
		}
	}

	handleLoad(e) {
		this.triggerLoad();
	}

	handleNear(entries) {
		const entry = entries[entries.length - 1];
		this.setState({
			isNear: entry.isIntersecting,
		});

		if (this.hasParallax) {
			// Started one screen early, so the image is in its place before it can be seen
			if (entry.isIntersecting) this.startParallax();
			else this.stopParallax();
		}
	}

	triggerLoad() {
		if ("decode" in this.ref.img) {
			// Force the browser to decode the image off the main thread BEFORE we visually reveal it.
			// This prevents the massive CPU hitch on first-time scrolling.
			this.ref.img
				.decode()
				.then(() => {
					this.setState({ isLoaded: true });
				})
				.catch(() => {
					this.setState({ isLoaded: true });
				});
		} else {
			this.setState({ isLoaded: true });
		}
	}

	handleIntersect(entries) {
		const entry = entries[entries.length - 1];

		this.setState({
			isVisible: entry.isIntersecting,
		});
	}

	handleScroll(e) {
		// Execute synchronously to eliminate 1-frame latency.
		// Modern browsers throttle scroll events natively to the display refresh rate.
		// Since updateParallax() only performs DOM writes and no reads, it's completely safe
		// from Layout Thrashing and doesn't need a rAF debounce.
		this.currentScrollY = e.scroll;
		this.updateParallax();
	}

	handleResize(entries) {
		// Extract data synchronously because `gia` reuses the entries array globally for performance
		const entry = entries[entries.length - 1];
		if (!entry || !entry.contentRect) return;

		const width = entry.contentRect.width;
		const height = entry.contentRect.height;

		const isWidthChange = this._latestResizeWidth !== undefined && this._latestResizeWidth !== width;
		const isFirstRun = this._latestResizeWidth === undefined;

		// 1. Immediately update layout and parallax for smooth responsive resizing
		// without any "snapping" or lag. We explicitly ignore vertical-only resizes to prevent
		// parallax jumps on mobile when the URL bar hides/shows.
		if (isWidthChange) this.handleBodyResize();

		// 2. We keep the debounce strictly for the `sizes` update to prevent browser
		// string-parsing lag and layout recalculation bugs during the drag.
		this._latestResizeWidth = width;
		this._latestResizeHeight = height;

		clearTimeout(this._resizeTimer);

		const applySizes = () => {
			const w = this._latestResizeWidth;
			const h = this._latestResizeHeight;
			let sizeUpdates = [];

			if (this.ref.img && w > 0) {
				const currentSizes = this.ref.img.getAttribute("sizes");

				let imgElWidth = w;
				let imgElHeight = h;

				if (this.hasParallax) {
					const speed = Math.abs(this.options.parallaxSpeed);
					if (this.options.parallaxDirection === "vertical") {
						imgElHeight *= 1 + speed;
					} else {
						imgElWidth *= 1 + speed;
					}
				}

				let renderWidth = imgElWidth;

				const imgNaturalWidth = this.ref.img.naturalWidth || parseFloat(this.ref.img.getAttribute("width")) || imgElWidth;
				const imgNaturalHeight = this.ref.img.naturalHeight || parseFloat(this.ref.img.getAttribute("height")) || imgElHeight;

				if (imgNaturalWidth && imgNaturalHeight) {
					const imgRatio = imgNaturalWidth / imgNaturalHeight;
					const elRatio = imgElWidth / imgElHeight;

					if (elRatio < imgRatio) {
						renderWidth = imgElHeight * imgRatio;
					}
				}

				// Bin sizes to 25px intervals and only update if we need a LARGER image.
				// This heavily prevents image flashing caused by constant `sizes` changes
				// re-triggering decoding="async" or lazy loading evaluation.
				const binnedWidth = Math.ceil(renderWidth / 25) * 25;

				// Parse the current sizes to compare. If it's something like "100vw", this will be 0.
				const currentWidthMatch = currentSizes ? currentSizes.match(/^(\d+)px$/) : null;
				const currentParsedWidth = currentWidthMatch ? parseInt(currentWidthMatch[1], 10) : 0;

				if (binnedWidth > currentParsedWidth) {
					sizeUpdates.push(`${binnedWidth}px`);
				}
			}

			// Perform DOM writes LAST
			if (sizeUpdates.length > 0) {
				this.mutate(() => {
					if (this.ref.img) {
						// In this loop it's always the same image ref, but keeping the logic general
						this.ref.img.setAttribute("sizes", sizeUpdates[0]);
					}
				});
			}
		};

		if (isFirstRun) {
			// Skip initial sizes calculation for eager images to prevent double-fetching on load
			const isLazy = this.ref.img && this.ref.img.getAttribute("loading") === "lazy";
			if (isLazy) {
				applySizes();
			}
		} else {
			this._resizeTimer = setTimeout(applySizes, 150);
		}
	}

	cacheLayout() {
		const scroller = ImageHolder.getScroller();
		const rect = this.element.getBoundingClientRect();
		const headerOffset = this.headerElement ? this.headerElement.offsetHeight : 0;

		// Read together with the rect: a position from an earlier scroll event may not match it
		this.currentScrollY = scroller.scrollTop;
		const elementTop = rect.top + this.currentScrollY;

		// Starts when the element's top is at the bottom of the viewport and ends when it is hidden behind
		// the header. With startFromTop: starts at the header and ends when it has left the viewport.
		const { startFromTop } = this.options;
		this.scrollRange.start = elementTop - (startFromTop ? headerOffset : window.innerHeight);
		this.scrollRange.end = elementTop + rect.height - (startFromTop ? 0 : headerOffset);
	}

	renderParallax() {
		if (!this.isParallaxActive) return;

		// Also with a timeline: this is the position on a page that is too short to scroll, where timelines
		// have no effect
		this.updateParallax();

		// A CSS variable can't be animated off the main thread, so parallaxCssVar always uses scroll events
		const timeline = this.options.parallaxCssVar ? null : ImageHolder.getTimeline();
		if (timeline) {
			this.updateAnimation(timeline);
		} else if (!this.isScrollBound) {
			this.isScrollBound = true;
			this.observeScroll(this.handleScroll);
		}
	}

	/**
	 * Ties the image to the scroll position with a scroll timeline. Browsers scroll on a separate thread, so
	 * an image that is moved by a scroll event always trails the page, and stutters while scripts are busy.
	 * The animation runs on the same thread as the scrolling: both move in the same frame, at any refresh rate.
	 */
	updateAnimation(timeline) {
		// Strings, because Chrome misreads CSS.px() here
		const rangeStart = this.scrollRange.start + "px";
		const rangeEnd = this.scrollRange.end + "px";

		if (!this.animation) {
			this.animation = this.ref.img.animate(
				{ transform: [this.getTransform(-this.maxOffset), this.getTransform(this.maxOffset)] },
				{ timeline, fill: "both", rangeStart, rangeEnd },
			);
		} else if (this._rangeStart !== rangeStart || this._rangeEnd !== rangeEnd) {
			this.animation.rangeStart = rangeStart;
			this.animation.rangeEnd = rangeEnd;
		}
		this._rangeStart = rangeStart;
		this._rangeEnd = rangeEnd;
	}

	/** Moves the image to the position for `currentScrollY`. */
	updateParallax() {
		const { start, end } = this.scrollRange;

		// Normalize progress from 0 (just entered) to 1 (just left)
		let progress = (this.currentScrollY - start) / (end - start);
		if (!(progress > 0)) progress = 0;
		else if (progress > 1) progress = 1;

		if (this.options.parallaxCssVar) {
			// Bitwise truncation is significantly faster than Math.round in hot loops
			const roundedProgress = (progress * 10000 | 0) / 10000;
			if (this._lastParallaxProgress !== roundedProgress) {
				this._lastParallaxProgress = roundedProgress;
				this.element.style.setProperty("--parallax-scroll-progress", roundedProgress);
			}
		} else {
			this.setOffset(progress);
		}
	}

	setOffset(progress) {
		// Map progress 0 -> 1 to an offset from -maxOffset to +maxOffset, truncated to 4 decimal places
		const offsetPercent = ((progress - 0.5) * 2 * this.maxOffset * 10000 | 0) / 10000;

		// Compare numbers instead of allocating and comparing new strings every frame
		if (this._lastOffsetPercent !== offsetPercent) {
			this._lastOffsetPercent = offsetPercent;
			this.ref.img.style.transform = this.getTransform(offsetPercent);
		}
	}

	getTransform(offsetPercent) {
		return this.isHorizontal ? "translate3d(" + offsetPercent + "%, 0, 0)" : "translate3d(0, " + offsetPercent + "%, 0)";
	}

	/** The element that scrolls the page. Lenis can be set up to scroll a wrapper instead of the window. */
	static getScroller() {
		return window.lenis?.rootElement || document.scrollingElement || document.documentElement;
	}

	/** One timeline shared by every ImageHolder, or null where the browser can't tie it to a pixel range. */
	static getTimeline() {
		if (ImageHolder.supportsTimeline === undefined) {
			ImageHolder.supportsTimeline = false;
			try {
				const animation = document.createElement("div").animate(
					{ opacity: [0, 1] },
					{ timeline: new ScrollTimeline({ source: document.documentElement }), rangeStart: "1px", rangeEnd: "2px" },
				);
				ImageHolder.supportsTimeline = animation.rangeStart.offset.value === 1 && animation.rangeEnd.offset.value === 2;
				animation.cancel();
			} catch (err) {} // Not supported
		}
		if (!ImageHolder.supportsTimeline) return null;

		const source = ImageHolder.getScroller();
		if (ImageHolder.timeline?.source !== source) {
			ImageHolder.timeline = new ScrollTimeline({ source, axis: "block" });
		}
		return ImageHolder.timeline;
	}
}

gia.register(ImageHolder, { priority: 100 });

/*
========================================
EXPECTED HTML
========================================

<div data-component="ImageHolder" data-options='{"parallaxSpeed": 0.2, "parallaxCssVar": false, "startFromTop": false}'>
  <img data-ref="img" src="fallback.jpg" srcset="..." sizes="100vw" alt="A nice image" loading="lazy" />
</div>

With prefers-reduced-motion there is no parallax: the image stays centered and fills the element.

========================================
SUGGESTED SCSS
========================================

div[data-component="ImageHolder"] {
  position: relative;
  overflow: hidden;
  contain: strict;
  user-select: none;
  pointer-events: none;

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 50%;
    display: block;
    
    // Use 0.001 instead of 0 to force the browser to keep it in the render tree 
    // so it respects the will-change: transform pre-warming.
    opacity: 0.001; 

    transition: opacity 0.9s ease;
  }

  // 1. Trigger the heavy GPU texture upload OFF-SCREEN to hide the stutter
  &[data-is-near="true"] img {
    will-change: transform;
  }

  // 2. Trigger the visual fade-in right as it visually enters the viewport
  &[data-is-visible="true"][data-is-loaded="true"] img {
    opacity: 1;
  }

  // --- Advanced Usage: parallaxCssVar ---
  // If "parallaxCssVar": true is passed, JS will NOT apply inline transforms.
  // Instead it sets --parallax-scroll-progress (0.0000 to 1.0000) on the ImageHolder element.
  // With prefers-reduced-motion it always is 0.5, like in the middle of the viewport.
  // You can use this to drive opacity, scale, rotations, etc:
  //
  // &[data-options*='"parallaxCssVar": true'] img,
  // &[data-options*='"parallaxCssVar":true'] img {
  //   transform: scale(calc(1 + (var(--parallax-scroll-progress, 0) * 0.2)));
  // }
}
*/
