// Speeds are in pixels per frame of a 60Hz display, whatever the refresh rate of the actual display is
const MARQUEE_FRAME = 1000 / 60;
// A link to a place further down scrolls the whole way in a single event
const MARQUEE_MAX_SCROLL_SPEED = 100;

class Marquee extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			speed: 1, // Base scroll speed (pixels per frame at 60Hz)
			direction: "left", // 'left' or 'right'
			pauseOnHover: false,
			reactToScroll: false, // Speeds up while the page scrolls, and turns around when it scrolls up
			reactToMouse: false,
		};

		this.ref = {
			track: null,
		};

		this.setState({
			isDragging: false,
			isHovered: false,
		});

		this.originalItems = [];
		this.clones = [];
		this.itemWidths = new Map();
		this.contentWidth = 0;
		this.containerWidth = 0;

		this.currentOffset = 0; // Always in (-contentWidth, 0]
		this.pendingShift = 0; // Pixels moved by input since the last frame
		this.isNear = false; // Within one screen of the viewport

		// The marquee moves in one of two ways:
		// - `animation`: at a constant speed, as an animation the browser runs without any JavaScript
		// - `frameId`: frame by frame, only while something changes the speed (drag, hover, scroll, mouse)
		this.animation = null;
		this.frameId = null;
		this.lastTime = null;
		this.lastInputTime = -Infinity;

		// Respect prefers-reduced-motion
		this.prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		// Drag state
		this.dragStartX = 0;
		this.hasDragged = false; // The pointer moved, so releasing it is not a click
		this.lastDragX = 0;
		this.lastDragTime = 0;
		this.dragVelocity = 0;
		this.dragWeight = 0;

		// Scroll acceleration state
		this.scrollVelocity = 0;
		this.lastScrollTime = -Infinity;
		this.lastScroll = 0;
		this.maxScroll = 0;
		this.turn = 1; // -1 after scrolling up: everything moves against the direction in the options

		// Smooth deceleration multiplier
		this.speedMultiplier = 1;

		this.centerX = window.innerWidth / 2;
	}

	mount() {
		if (!this.ref.track) return;

		// Prevent flexbox blowout
		this.element.style.minWidth = "0";
		this.element.style.maxWidth = "100%";

		// Prevent main thread hitches when marquee contains lazy images
		const images = this.element.querySelectorAll("img");
		for (let i = 0; i < images.length; i++) {
			images[i].setAttribute("decoding", "async");
		}

		// Force strict stacking context to prevent overlapping layers
		this.element.style.transform = "translateZ(0)";

		// An earlier instance on this element has left its wrapper and the copies of it, so it doesn't jump when it
		// is destroyed. The items are in the first one.
		const wrapper = this.ref.track.querySelector(":scope > [data-marquee-items]");
		this.originalItems = [...(wrapper || this.ref.track).children];
		if (this.originalItems.length === 0) return;

		this.setupClones();

		const isStill = this.prefersReducedMotion || this.options.reactToMouse;
		this.baseSpeed = isStill ? 0 : this.options.speed * (this.options.direction === "left" ? -1 : 1);
		this.mouseSpeedFactor = this.options.speed / this.centerX;

		// Observe resize to adjust clones and bounds
		this.observeResize(this.element, this.handleResize);
		// An image without dimensions changes the width of its item once it has loaded
		for (let i = 0; i < this.originalItems.length; i++) {
			this.observeResize(this.originalItems[i], this.handleItemResize);
		}

		// Starts one screen early, so the marquee already moves when it scrolls into view
		this.observeIntersection(this.element, this.handleNear, { rootMargin: "100% 0px 100% 0px" });

		this.bindScroll();
		this.initDrag();
		this.initHover();
		this.initMouseReact();
	}

	unmount() {
		this.rest();
		clearTimeout(this._resizeTimer);
	}

	handleNear(entries) {
		this.isNear = entries[entries.length - 1].isIntersecting;
		if (this.isNear) this.wake();
		else this.rest();
	}

	/** Moves the marquee frame by frame until its speed is constant again. Call it after any input. */
	wake() {
		if (this.frameId || !this.isNear || !this.contentWidth) return;
		this.lastTime = null;
		this.frameId = window.requestAnimationFrame(this.tick);
	}

	/** Stops the marquee where it is. */
	rest() {
		window.cancelAnimationFrame(this.frameId);
		this.frameId = null;
		if (this.animation) {
			this.stopAnimation();
			this.renderPosition();
		}
	}

	bindScroll() {
		if (!this.options.reactToScroll) return;
		this.lastScroll = this.getScroller().scrollTop;
		this.observeScroll(this.handleScroll);
	}

	/** Lenis can be set up to scroll a wrapper instead of the window. */
	getScroller() {
		return window.lenis?.rootElement || document.documentElement;
	}

	initHover() {
		if (this.options.pauseOnHover) {
			this.listen("mouseenter", this.onMouseEnter);
			this.listen("mouseleave", this.onMouseLeave);
		}
	}

	onMouseEnter() {
		this.setState({ isHovered: true });
		this.wake();
	}

	onMouseLeave() {
		this.setState({ isHovered: false });
		this.wake();
	}

	initMouseReact() {
		if (this.options.reactToMouse && !this.prefersReducedMotion) {
			this.listen(window, "mousemove", this.onMouseMove, { passive: true });
		}
	}

	onMouseMove(e) {
		this.baseSpeed = (this.centerX - e.clientX) * this.mouseSpeedFactor;
		this.lastInputTime = document.timeline.currentTime;
		this.wake();
	}

	handleScroll({ scroll }) {
		// iOS scrolls past both ends of the page and bounces back: that is no change of direction
		if (scroll > this.maxScroll) {
			const scroller = this.getScroller();
			this.maxScroll = scroller.scrollHeight - scroller.clientHeight;
		}
		const position = Math.max(0, Math.min(scroll, this.maxScroll));
		const distance = position - this.lastScroll;
		this.lastScroll = position;
		if (distance === 0) return;

		// The mouse decides about the direction as well
		if (!this.options.reactToMouse) this.turn = Math.sign(distance);
		if (!this.isNear) return;

		// Half as far as the page, along the direction of the marquee when it scrolls down
		const factor = this.options.direction === "left" ? -0.5 : 0.5;
		const velocity = Math.max(-MARQUEE_MAX_SCROLL_SPEED, Math.min(distance * factor, MARQUEE_MAX_SCROLL_SPEED));

		if (this.prefersReducedMotion) {
			this.pendingShift += velocity;
		} else {
			// It is the distance since the previous frame, which gets shorter the more frames there are
			const now = document.timeline.currentTime;
			const elapsed = now - this.lastScrollTime;
			this.lastScrollTime = now;
			this.scrollVelocity = elapsed > 0 && elapsed < 50 ? (velocity / elapsed) * MARQUEE_FRAME : velocity;
		}
		this.wake();
	}

	initDrag() {
		// Vertical swipes scroll the page, horizontal ones drag the marquee
		this.element.style.touchAction = "pan-y";
		this.listen("pointerdown", this.onPointerDown);
		// Captured, so it comes before the handlers of the items
		this.listen("click", this.onClick, { capture: true });

		// Prevent default drag behaviors on images and links within track
		this.listen(this.ref.track, "dragstart", this.preventDrag);
	}

	preventDrag(e) {
		e.preventDefault();
	}

	onPointerDown(e) {
		// Only handle primary button (left click) or touch
		if (e.button !== 0 && e.pointerType === "mouse") return;
		if (this.state.isDragging) return; // Another finger

		this.setState({ isDragging: true });
		this.dragStartX = this.lastDragX = e.clientX;
		this.hasDragged = false;
		this.lastDragTime = e.timeStamp;
		this.dragVelocity = this.dragWeight = 0;
		this.scrollVelocity = 0;
		// Stop at once, so the item stays under the finger. The speed eases back in after the drag.
		this.speedMultiplier = 0;

		this.dragListeners = [
			this.listen(window, "pointermove", this.onPointerMove, { passive: true }),
			this.listen(window, "pointerup", this.onPointerUp),
			this.listen(window, "pointercancel", this.onPointerUp),
		];

		// Optional: add a grabbing cursor class
		this.element.style.cursor = "grabbing";
		this.wake();
	}

	onPointerMove(e) {
		// A few pixels are no drag, a hand is never perfectly still during a click
		if (Math.abs(e.clientX - this.dragStartX) > 5) this.hasDragged = true;

		const deltaX = e.clientX - this.lastDragX;
		const elapsed = Math.max(e.timeStamp - this.lastDragTime, 1);

		// Averaged over the last ~40ms: on a fast display a single event covers only a pixel or two,
		// far too little to tell the speed. Dividing by the weight corrects for the start from zero.
		const keep = Math.exp(-elapsed / 40);
		this.dragVelocity = this.dragVelocity * keep + (deltaX / elapsed) * MARQUEE_FRAME * (1 - keep);
		this.dragWeight = this.dragWeight * keep + 1 - keep;

		// Rendered by tick() in this same frame
		this.pendingShift += deltaX;
		this.lastDragX = e.clientX;
		this.lastDragTime = e.timeStamp;
		this.wake();
	}

	onPointerUp(e) {
		this.setState({ isDragging: false });
		this.element.style.cursor = "";

		this.dragListeners.forEach((remove) => remove());

		// Keep the momentum, unless the pointer was held still before it was released
		if (e.timeStamp - this.lastDragTime < 50 && this.dragWeight && !this.prefersReducedMotion) {
			this.scrollVelocity = this.dragVelocity / this.dragWeight;
		}
		this.wake();
	}

	/** Releasing the pointer over a link after a drag must not open the link. */
	onClick(e) {
		// Clicks of the keyboard and of scripts have no count. They don't belong to the last drag.
		if (!this.hasDragged || e.detail === 0) return;
		this.hasDragged = false;
		e.preventDefault();
		e.stopPropagation();
	}

	handleResize(entries) {
		const entry = entries[entries.length - 1];
		if (!entry || !entry.contentRect) return;

		// Prevent exponential growth by clamping width
		const newWidth = Math.min(entry.contentRect.width, window.innerWidth * 2);

		const isFirstRun = this.containerWidth === 0;

		// Prevent micro-pixel ResizeObserver loops
		if (!isFirstRun && Math.abs(this.containerWidth - newWidth) < 1) return;

		this.containerWidth = newWidth;
		this.centerX = window.innerWidth / 2;
		this.mouseSpeedFactor = this.options.speed / this.centerX;

		if (isFirstRun) {
			this.updateBounds();
		} else {
			this.scheduleUpdateBounds();
		}
	}

	handleItemResize(entries) {
		// Prevent micro-pixel ResizeObserver loops, like in handleResize()
		let hasChanged = false;
		for (let i = 0; i < entries.length; i++) {
			const { target, contentRect } = entries[i];
			if (Math.abs((this.itemWidths.get(target) ?? 0) - contentRect.width) < 1) continue;
			this.itemWidths.set(target, contentRect.width);
			hasChanged = true;
		}

		// The first call comes before anything has been measured
		if (hasChanged && this.contentWidth) this.scheduleUpdateBounds();
	}

	scheduleUpdateBounds() {
		clearTimeout(this._resizeTimer);
		this._resizeTimer = setTimeout(this.updateBounds, 150);
	}

	updateBounds() {
		if (!this.originalWrapper) return;

		this.mutate(() => {
			// Clear inline width before measuring to allow natural flex sizing
			this.originalWrapper.style.width = "";

			this.measure(() => {
				const contentWidth = Math.ceil(this.originalWrapper.getBoundingClientRect().width);

				if (contentWidth === 0) return;

				// We only need enough copies so that contentWidth * numCopies >= containerWidth + contentWidth
				const requiredCopies = Math.min(50, Math.ceil(this.containerWidth / contentWidth) + 1);

				this.mutate(() => {
					this.originalWrapper.style.width = contentWidth + "px";

					if (contentWidth !== this.contentWidth) {
						// The running animation is made for the old width
						if (this.animation) this.stopAnimation();
						this.contentWidth = contentWidth;

						// Ensure existing clones also update their width
						for (let i = 0; i < this.clones.length; i++) {
							this.clones[i].style.width = contentWidth + "px";
						}
					}

					// Adjust the number of clones
					const currentTotalCopies = 1 + this.clones.length;

					if (requiredCopies > currentTotalCopies) {
						for (let i = currentTotalCopies; i < requiredCopies; i++) {
							// Use node.cloneNode(true) to cleanly copy the wrapper and its contents
							const cloneWrapper = this.originalWrapper.cloneNode(true);

							cloneWrapper.setAttribute("aria-hidden", "true");
							cloneWrapper.setAttribute("data-nosnippet", "");

							// Make inner items also hidden for safety
							const children = cloneWrapper.children;
							for (let j = 0; j < children.length; j++) {
								children[j].setAttribute("aria-hidden", "true");
								children[j].setAttribute("data-nosnippet", "");
							}

							// The mouse can use the links in a copy, but the keyboard gets to each of them only once
							const focusable = cloneWrapper.querySelectorAll("a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]");
							for (let j = 0; j < focusable.length; j++) {
								focusable[j].tabIndex = -1;
							}

							this.clones.push(cloneWrapper);
							this.ref.track.appendChild(cloneWrapper);
						}
					}

					// Explicitly set the width of the track to prevent the browser from
					// continuously recalculating the bounding box of the flex container on every frame
					this.ref.track.style.width = contentWidth * (1 + this.clones.length) + "px";

					if (!this.animation) {
						this.renderPosition();
						this.wake();
					}
				});
			});
		});
	}

	tick(time) {
		this.frameId = null;

		// Take over from the animation at the exact position it has in this frame
		if (this.animation) this.stopAnimation();

		// Normalize against a standard 60fps frame for consistent speed across refresh rates.
		// Capped at 2 to prevent huge jumps on lag spikes.
		const timeScale = this.lastTime === null ? 0 : Math.min((time - this.lastTime) / MARQUEE_FRAME, 2);
		this.lastTime = time;

		const { isDragging, isHovered } = this.state;
		// Below 0 it turns around, and slows down for that like for everything else
		const targetMultiplier = isDragging ? 0 : (this.options.pauseOnHover && isHovered ? 0.5 : 1) * this.turn;

		// Frame-rate independent exponential smoothing
		const decay = Math.pow(0.9, timeScale);

		this.speedMultiplier += (targetMultiplier - this.speedMultiplier) * (1 - decay);
		if (Math.abs(targetMultiplier - this.speedMultiplier) < 0.001) this.speedMultiplier = targetMultiplier;

		this.currentOffset +=
			this.pendingShift + (this.scrollVelocity + this.baseSpeed * this.speedMultiplier) * timeScale;
		this.pendingShift = 0;

		// Decay the scroll velocity (friction)
		this.scrollVelocity *= decay;
		if (Math.abs(this.scrollVelocity) < 0.01) this.scrollVelocity = 0;

		this.renderPosition();

		const isSpeedConstant =
			!isDragging &&
			this.speedMultiplier === targetMultiplier &&
			this.scrollVelocity === 0 &&
			time - this.lastInputTime > 150; // The mouse may still be moving (reactToMouse)

		if (isSpeedConstant) this.startAnimation();
		else this.frameId = window.requestAnimationFrame(this.tick);
	}

	/**
	 * Continues at the current speed as an animation. The browser runs it on the compositor thread: it stays
	 * smooth while scripts are busy, uses the full refresh rate of the display, and costs no JavaScript.
	 */
	startAnimation() {
		const speed = this.baseSpeed * this.speedMultiplier;
		if (speed === 0) return;

		const { contentWidth } = this;
		const steps = speed < 0 ? [0, -contentWidth] : [-contentWidth, 0];
		const duration = (contentWidth / Math.abs(speed)) * MARQUEE_FRAME;

		this.animation = this.ref.track.animate(
			{ transform: [this.getTransform(steps[0]), this.getTransform(steps[1])] },
			{ duration, iterations: Infinity },
		);
		this.animationStart = steps[0];

		// Setting the start time instead of the current time starts it in this frame, without a pause
		const progress = Math.abs(this.currentOffset - steps[0]) / contentWidth;
		this.animation.startTime = document.timeline.currentTime - progress * duration;
	}

	/** Ends the animation and takes over its position. The caller renders it. */
	stopAnimation() {
		const { progress } = this.animation.effect.getComputedTiming();
		const { contentWidth } = this;
		this.currentOffset = this.animationStart + (this.animationStart === 0 ? -progress : progress) * contentWidth;
		this.animation.cancel();
		this.animation = null;
	}

	renderPosition() {
		if (this.contentWidth === 0) return;

		// Seamless wrap logic using modulo to handle large jumps. We move the track to the left,
		// so the offset has to be in (-contentWidth, 0].
		let offset = this.currentOffset % this.contentWidth;
		if (offset > 0) offset -= this.contentWidth;
		this.currentOffset = offset;

		// We use sub-pixel rendering (no rounding to whole pixels) to ensure perfectly smooth movement
		// at extremely slow speeds (e.g., when the mouse is near the center).
		// We can round to 2 decimal places to avoid noisy floating point strings
		const roundedOffset = Math.round(offset * 100) / 100;

		if (this._lastRoundedOffset !== roundedOffset) {
			this._lastRoundedOffset = roundedOffset;
			this.ref.track.style.transform = this.getTransform(roundedOffset);
		}
	}

	getTransform(offset) {
		return "translate3d(" + offset + "px, 0, 0)";
	}

	setupClones() {
		// Clean up existing clones if any
		for (let i = 0; i < this.clones.length; i++) {
			this.clones[i].remove();
		}
		this.clones.length = 0;

		// We need to calculate how many clones are needed.
		// Create a single container wrapper for the original items to easily measure its full width.
		// Append original items into this wrapper instead of using outerHTML to preserve event listeners/refs.

		this.ref.track.replaceChildren();

		const originalWrapper = document.createElement("div");
		originalWrapper.setAttribute("data-marquee-items", "");
		originalWrapper.style.display = "flex"; // Ensure it's inline
		originalWrapper.style.flexShrink = "0"; // Prevent shrinking

		for (let i = 0; i < this.originalItems.length; i++) {
			originalWrapper.appendChild(this.originalItems[i]);
		}

		this.ref.track.appendChild(originalWrapper);
		this.originalWrapper = originalWrapper;
	}
}

gia.register(Marquee);
