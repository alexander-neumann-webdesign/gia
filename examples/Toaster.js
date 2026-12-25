class Toaster extends gia.Component {
	constructor(element) {
		super(element);

		// Component options configurable via data-options
		this.options = {
			duration: 4000,
			gap: 14,
			maxVisible: 3,
			expandOnHover: true,
			swipeThreshold: 50,
			swipeVelocity: 0.11,
			closeButton: false,
		};

		// State
		this.toasts = []; // Array of toast objects
		this.toastCounter = 0;

		// Leverage Gia's automatic state-to-attribute mapping on the root element
		this.setState({
			isExpanded: false,
		});

		// Swipe tracking
		this.activeSwipeToast = null;
		this.pointerStart = null;
		this.swipeDirection = null;
		this.swipeListeners = [];
		this.collapseTimeout = null;
		this.isPaused = false; // No toast is dismissed automatically while the list is hovered or focused
		this.isDismissing = false;
		this.dismissResetTimeout = null;

		// Note: No manual .bind(this) needed! Gia automatically binds all custom methods.
	}

	mount() {
		// Listen to global toast events
		this.on("toast", this.handleToastEvent);

		// Set up gesture and interaction listeners
		this.listen("pointerdown", this.handlePointerDown);
		this.listen("click", this.handleClick);

		if (this.options.expandOnHover) {
			this.listen("mouseenter", this.handleMouseEnter);
			this.listen("mouseleave", this.handleMouseLeave);
			this.listen(document, "mouseover", this.handleDocumentMouseOver);
			// Accessibility for keyboard navigation
			this.listen("focusin", this.handleFocusIn);
			this.listen("focusout", this.handleMouseLeave);
		}

		// WCAG: allow dismissing via Escape key
		this.listen(document, "keydown", this.handleKeyDown);

		// Handle window resize for dynamic heights
		this.observeWindowResize(this.handleResize);
	}

	unmount() {
		// Cleanup timeouts
		for (let i = 0; i < this.toasts.length; i++) {
			clearTimeout(this.toasts[i].timeout);
		}
		if (this.collapseTimeout) {
			clearTimeout(this.collapseTimeout);
		}
		if (this.dismissResetTimeout) {
			clearTimeout(this.dismissResetTimeout);
		}

		// Without the component nothing would remove them anymore
		this.element.querySelectorAll(".gia-toast").forEach((toastEl) => toastEl.remove());
	}

	stateChange(changes) {
		if ("isExpanded" in changes) {
			this.updateToasts();
		}
	}

	handleResize() {
		this.mutate(this.updateToasts);
	}

	handleToastEvent(data) {
		// Add default properties
		const toastOptions = Object.assign(
			{
				title: "",
				description: "",
				type: "default", // default, success, error, info
				duration: this.options.duration,
				closeButton: this.options.closeButton,
			},
			data,
		);

		this.addToast(toastOptions);
	}

	addToast(options) {
		const id = ++this.toastCounter;

		// Create the DOM element
		const toastEl = document.createElement("li");
		toastEl.className = "gia-toast";
		toastEl.setAttribute("data-id", id);
		toastEl.setAttribute("data-type", options.type);
		toastEl.style.touchAction = "none"; // Swipes move the toast, not the page

		// WCAG: Semantic roles and live regions
		if (options.type === "error") {
			toastEl.setAttribute("role", "alert");
			toastEl.setAttribute("aria-live", "assertive");
		} else {
			toastEl.setAttribute("role", "status");
			toastEl.setAttribute("aria-live", "polite");
		}

		toastEl.setAttribute("data-removed", "false");
		toastEl.setAttribute("data-front", "true");

		// Build inner HTML markup safely
		if (options.title) {
			const titleEl = document.createElement("div");
			titleEl.className = "gia-toast-title";
			titleEl.textContent = options.title;
			toastEl.appendChild(titleEl);
		}
		if (options.description) {
			const descEl = document.createElement("div");
			descEl.className = "gia-toast-desc";
			descEl.textContent = options.description;
			toastEl.appendChild(descEl);
		}
		if (options.closeButton) {
			toastEl.insertAdjacentHTML('beforeend', `<button class="gia-toast-close" aria-label="Close" title="Close"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>`);
		}

		const toast = {
			id,
			element: toastEl,
			timeout: null,
			startedAt: 0,
			remaining: options.duration, // Milliseconds until it is dismissed automatically
		};

		if (!this.isPaused) this.startTimer(toast);

		// Prepend to array (newest first/at index 0)
		this.toasts.unshift(toast);

		this.mutate(() => {
			this.element.appendChild(toastEl);
			this.updateToasts();
		});
	}

	startTimer(toast) {
		if (toast.timeout || toast.remaining === Infinity) return;
		toast.startedAt = Date.now();
		toast.timeout = setTimeout(() => this.dismissToast(toast.id), Math.max(toast.remaining, 0));
	}

	/** Can be called more than once, for example by the mouse and by the keyboard focus. */
	pauseTimer(toast) {
		if (!toast.timeout) return;
		clearTimeout(toast.timeout);
		toast.timeout = null;
		toast.remaining -= Date.now() - toast.startedAt;
	}

	dismissToast(id, direction = "y") {
		const index = this.toasts.findIndex((t) => t.id === id);
		if (index === -1) return;

		const toast = this.toasts[index];
		clearTimeout(toast.timeout);
		if (this.activeSwipeToast === toast) this.endSwipe();

		// Set a flag so handleMouseLeave knows a toast was just dismissed
		this.isDismissing = true;
		if (this.dismissResetTimeout) clearTimeout(this.dismissResetTimeout);
		this.dismissResetTimeout = setTimeout(() => {
			this.isDismissing = false;
		}, 50);

		this.mutate(() => {
			toast.element.setAttribute("data-removed", direction);
			toast.element.style.pointerEvents = "none";
			toast.element.style.opacity = "0";
			toast.element.style.transition = ""; // Ensure transition is active

			// Remove from DOM after transition completes (400ms matches CSS)
			setTimeout(() => {
				if (toast.element.parentNode) {
					toast.element.parentNode.removeChild(toast.element);
				}
			}, 400);
		});

		// Remove from active tracking array
		this.toasts.splice(index, 1);
		this.releaseFocus(toast.element, this.toasts[Math.max(index - 1, 0)]);
		if (!this.toasts.length) this.collapse(); // Nothing left to hover, also without a "mouseleave"
		this.mutate(this.updateToasts);
	}

	/** The focus must not stay in a toast that disappears: it would keep the list expanded for good. */
	releaseFocus(toastEl, nextToast) {
		const { activeElement } = document;
		if (!toastEl.contains(activeElement)) return;

		// Keyboard users continue with the next toast, or where they came from
		if (activeElement.matches(":focus-visible")) {
			const target = nextToast?.element.querySelector("button, a") || this.previousFocus;
			target?.focus({ preventScroll: true });
		}
		if (document.activeElement === activeElement) activeElement.blur();
	}

	/** Positions all toasts. Has to be called in the mutate phase. */
	updateToasts() {
		const { isExpanded } = this.state;
		const { maxVisible, gap } = this.options;

		// 1. Read from DOM. The heights only matter while the toasts are next to each other.
		const heights = [];
		for (let i = 0; isExpanded && i < this.toasts.length; i++) {
			heights.push(this.toasts[i].element.offsetHeight);
		}

		// 2. Write to DOM
		let currentOffset = 0;

		for (let i = 0; i < this.toasts.length; i++) {
			const toast = this.toasts[i];
			const el = toast.element;
			const isFront = i === 0;

			el.setAttribute("data-front", isFront.toString());

			// Set CSS variables that control stacking math
			el.style.setProperty("--index", i);
			el.style.setProperty("--toasts-before", i);
			el.style.setProperty("--z-index", this.toasts.length - i);

			if (isExpanded) {
				el.style.setProperty("--offset-y", `-${currentOffset}px`);
				if (i < maxVisible) {
					currentOffset += heights[i] + gap;
				}
			} else {
				el.style.setProperty("--offset-y", `0px`);
			}

			// Visibility logic applies to both expanded and collapsed states
			if (i >= maxVisible) {
				el.style.opacity = "0";
				el.style.pointerEvents = "none";
				el.inert = true; // WCAG: Remove from focus/screen-reader order
			} else {
				el.style.opacity = ""; // Not 1: a new toast couldn't fade in from its @starting-style
				el.style.pointerEvents = "auto";
				el.inert = false;
			}
		}
	}

	handleFocusIn(e) {
		if (e.relatedTarget && !this.element.contains(e.relatedTarget)) this.previousFocus = e.relatedTarget;
		this.handleMouseEnter();
	}

	handleMouseEnter() {
		if (this.collapseTimeout) {
			clearTimeout(this.collapseTimeout);
			this.collapseTimeout = null;
		}

		this.setState({ isExpanded: true });

		// Pause auto-dismiss timeouts
		this.isPaused = true;
		for (let i = 0; i < this.toasts.length; i++) {
			this.pauseTimer(this.toasts[i]);
		}
	}

	/** Browsers may send no "mouseleave" if the toast under the pointer was removed. */
	handleDocumentMouseOver(e) {
		if (this.isPaused && !this.collapseTimeout && !this.element.contains(e.target)) this.handleMouseLeave();
	}

	/** Stacks the toasts again, and lets their time go on. */
	collapse() {
		clearTimeout(this.collapseTimeout);
		this.collapseTimeout = null;
		this.isPaused = false;
		this.setState({ isExpanded: false });

		for (let i = 0; i < this.toasts.length; i++) {
			this.startTimer(this.toasts[i]);
		}
	}

	handleMouseLeave() {
		// Clear any existing timeout to prevent race conditions between focusout and mouseleave
		if (this.collapseTimeout) {
			clearTimeout(this.collapseTimeout);
		}

		// If a toast was just dismissed, the mouse hits empty space instantly, so we need a 450ms
		// delay to allow the next toast to finish its 400ms slide-up animation and catch the mouse.
		// If the user naturally moves their mouse away, we want it to be snappy (60ms).
		const delay = this.isDismissing ? 450 : 60;

		this.collapseTimeout = setTimeout(() => {
			this.collapseTimeout = null;

			// Double check if the user is still hovering or focused before actually collapsing.
			// This prevents bugs where focusout triggers a collapse while the mouse is still hovering!
			const isHovering = this.element.matches(":hover");
			const isFocused = this.element.contains(document.activeElement);

			if (isHovering || isFocused) {
				return;
			}

			this.collapse();
		}, delay);
	}

	handlePointerDown(e) {
		// Only the primary button, and only one finger at a time
		if (e.button !== 0 || this.activeSwipeToast) return;

		const closeBtn = e.target.closest(".gia-toast-close");
		if (closeBtn) return; // Let the click handler deal with the close button

		const toastEl = e.target.closest(".gia-toast");
		if (!toastEl) return;

		this.activeSwipeToast = this.toasts.find((t) => t.element === toastEl);
		if (this.activeSwipeToast) {
			this.pauseTimer(this.activeSwipeToast);
			this.pointerStart = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
			this.swipeDirection = null;

			// Attach global listeners only during active swipe
			this.swipeListeners = [
				this.listen(window, "pointermove", this.handlePointerMove),
				this.listen(window, "pointerup", this.handlePointerUp),
				this.listen(window, "pointercancel", this.handlePointerUp),
			];

			toastEl.style.transition = "none"; // Disable transition for 1:1 drag
		}
	}

	handlePointerMove(e) {
		if (!this.activeSwipeToast || e.pointerId !== this.pointerStart.id) return;

		const deltaX = e.clientX - this.pointerStart.x;
		const deltaY = e.clientY - this.pointerStart.y;

		// Lock axis based on initial movement
		if (!this.swipeDirection) {
			if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
				this.swipeDirection = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
			} else {
				return;
			}
		}

		// Browsers send this event right before they render, so the toast moves in the same frame
		const { style } = this.activeSwipeToast.element;
		if (this.swipeDirection === "x") {
			style.setProperty("--swipe-amount-x", `${deltaX}px`);
		} else {
			style.setProperty("--swipe-amount-y", `${Math.max(deltaY, 0)}px`); // Prevent swiping up
		}
	}

	handlePointerUp(e) {
		if (!this.activeSwipeToast || e.pointerId !== this.pointerStart.id) return;

		const deltaX = e.clientX - this.pointerStart.x;
		const deltaY = e.clientY - this.pointerStart.y;
		const timeTaken = Math.max(e.timeStamp - this.pointerStart.time, 1);

		const toast = this.activeSwipeToast;
		const el = toast.element;
		const direction = this.swipeDirection;

		let dismiss = false;

		if (e.type === "pointercancel") {
			// The browser took over the pointer: snap back
		} else if (direction === "x") {
			const velocityX = Math.abs(deltaX) / timeTaken;
			if (Math.abs(deltaX) > this.options.swipeThreshold || velocityX > this.options.swipeVelocity) {
				dismiss = true;
				if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
					// Maintain trajectory off-screen for a smooth exit. Otherwise it fades out where it was released.
					const sign = deltaX > 0 ? 1 : -1;
					el.style.setProperty("--swipe-amount-x", `${sign * 100}%`);
				}
			}
		} else if (direction === "y") {
			const velocityY = deltaY / timeTaken; // Negative if it was swiped up
			if (deltaY > this.options.swipeThreshold || velocityY > this.options.swipeVelocity) {
				dismiss = true;
			}
		}

		this.endSwipe();
		el.style.transition = ""; // Restore CSS transition

		if (dismiss) {
			this.dismissToast(toast.id, direction);
		} else {
			// Snap back into place
			el.style.setProperty("--swipe-amount-x", "0px");
			el.style.setProperty("--swipe-amount-y", "0px");
			if (!this.isPaused) this.startTimer(toast);
		}
	}

	endSwipe() {
		// Clean up global listeners
		this.swipeListeners.forEach((remove) => remove());

		this.activeSwipeToast = null;
		this.pointerStart = null;
		this.swipeDirection = null;
	}

	handleClick(e) {
		const closeBtn = e.target.closest(".gia-toast-close");
		if (closeBtn) {
			const toastEl = closeBtn.closest(".gia-toast");
			if (toastEl) {
				const id = parseInt(toastEl.getAttribute("data-id"), 10);
				this.dismissToast(id);
			}
		}
	}

	handleKeyDown(e) {
		if (e.key === "Escape" && this.toasts.length > 0) {
			// Dismiss the focused toast, or the front-most toast if none are focused
			const focusedToast = document.activeElement ? document.activeElement.closest(".gia-toast") : null;
			if (focusedToast) {
				const id = parseInt(focusedToast.getAttribute("data-id"), 10);
				this.dismissToast(id);
			} else {
				this.dismissToast(this.toasts[0].id);
			}
		}
	}
}

gia.register(Toaster, { priority: -100 });
