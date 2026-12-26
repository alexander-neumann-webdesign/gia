class BottomSheet extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			dampTop: 0.15,
			closeThreshold: 0.25,
			velocityThreshold: 0.4,
			scaleBackground: false, // How far is set in the SCSS: --bs-scale, --bs-radius and --bs-offset
			preventScroll: true,
			closeOnEscape: true,
			closeOnOutsideClick: true,
			trapBackButton: true,
		};

		this.physics = {
			scale: 0.97,
			radius: 12,
			offset: 14,
			opacity: 0.4,
		};

		this.ref = {
			drawer: null,
			overlay: null,
			scrollable: null,
			closeBtn: [],
		};

		this.dragState = {
			isDragging: false,
			startY: 0,
			currentY: 0,
			drawerHeight: 0,
			lastY: 0,
			lastTime: 0,
			velocity: 0,
			velocityWeight: 0,
			activePointerId: null,
		};
		this.dragListeners = []; // Remove functions of the listeners that are only needed during a drag

		this.activeElementBeforeOpen = null;
		this.isBackgroundScaled = false; // With scaleBackground, but without prefers-reduced-motion

		this.setState({
			isOpen: false,
			isDragging: false,
		});

		this.bottomSheetId = this.element.id;
		this.triggers = this.bottomSheetId ? document.querySelectorAll(`[data-bottom-sheet-target="${this.bottomSheetId}"]`) : [];
	}

	mount() {
		for (let i = 0; i < this.triggers.length; i++) {
			this.listen(this.triggers[i], "click", this.handleTriggerClick);
		}

		for (let i = 0; i < this.ref.closeBtn.length; i++) {
			this.listen(this.ref.closeBtn[i], "click", this.close);
			if (!this.ref.closeBtn[i].hasAttribute("aria-label")) {
				this.ref.closeBtn[i].setAttribute("aria-label", "Close modal");
			}
		}

		this.listen(this.ref.overlay, "click", this.handleOverlayClick);

		// Make fully compatible with Lenis smooth scrolling
		this.element.setAttribute("data-lenis-prevent", "true");

		if (this.ref.drawer) {
			this.observeResize(this.ref.drawer, this.handleDrawerResize);
			this.listen(this.ref.drawer, "pointerdown", this.handlePointerDown);
		}

		this.wrapper = document.querySelector("[data-bottom-sheet-wrapper]");

		// Below the edge of the screen, but the keyboard and screen readers would still get there
		this.element.inert = true;

		this.listen(document, "keydown", this.handleKeyDown);
		if (this.options.trapBackButton) {
			this.listen(window, "popstate", this.handlePopState);
		}

		if (this._isHash(this.bottomSheetId)) {
			this.setState({ isOpen: true });
		}
	}

	unmount() {
		// Destroyed while open, e.g. because the page content was swapped. `data-is-open` is removed by Gia.
		this._unlockPage();
	}

	/** Whether the URL points to this ID. Browsers encode the hash ("#h%C3%A4ufig"), but not the ID ("häufig"). */
	_isHash(id) {
		const hash = window.location.hash.slice(1);
		if (!id || !hash) return false;
		if (hash === id) return true;
		try {
			return decodeURIComponent(hash) === id;
		} catch (err) {
			return false; // Broken encoding, e.g. "#100%"
		}
	}

	/**
	 * Every open overlay of the page, the last one on top, and whether it keeps the page from scrolling. BottomSheet,
	 * LightboxGallery, Modal and OffCanvasMenu share it: the page scrolls again once none of them is left that
	 * prevents it, and Escape only closes the one on top.
	 */
	_getOpenOverlays() {
		return (window.giaOpenOverlays ||= new Map());
	}

	_isScrollPrevented() {
		return [...this._getOpenOverlays().values()].some(Boolean);
	}

	_isOnTop() {
		return [...this._getOpenOverlays().keys()].pop() === this;
	}

	/** Gives the page around the sheet back. Does nothing if the sheet isn't open. */
	_unlockPage() {
		if (!this.isPageLocked) return;
		this.isPageLocked = false;

		const overlays = this._getOpenOverlays();
		const hasPreventedScroll = overlays.get(this);
		overlays.delete(this);

		this.element.inert = true;
		// Another sheet below this one still needs it
		if (this.wrapper && ![...overlays.keys()].some((overlay) => overlay.wrapper === this.wrapper)) {
			this.wrapper.removeAttribute("inert");
		}

		if (hasPreventedScroll && !this._isScrollPrevented()) {
			document.body.style.overflow = "";
		}

		const { drawer, overlay } = this.ref;
		// Not this.mutate(): that is skipped once the sheet is destroyed, but the page must be unlocked anyway
		gia.mutate(() => {
			this._setExpanded(false);

			if (hasPreventedScroll && !this._isScrollPrevented() && window.lenis) window.lenis.start();

			if (this.isBackgroundScaled) {
				this.wrapper.removeAttribute("data-bottom-sheet-scaled");
				this.wrapper.style.transform = "";
				this.wrapper.style.borderRadius = "";
				this.wrapper.style.transition = "";
			}

			// Left over from dragging
			if (drawer) {
				drawer.style.transform = "";
				drawer.style.transition = "";
			}
			if (overlay) {
				overlay.style.opacity = "";
				overlay.style.transition = "";
			}
		});
	}

	_setExpanded(isExpanded) {
		for (let i = 0; i < this.triggers.length; i++) {
			this.triggers[i].setAttribute("aria-expanded", isExpanded ? "true" : "false");
		}
	}

	handleTriggerClick(e) {
		e.preventDefault();
		this.setState({ isOpen: true });
	}

	handleKeyDown(e) {
		if (this.options.closeOnEscape && this.state.isOpen && e.key === "Escape" && this._isOnTop()) {
			this.close();
		}
	}

	close(e) {
		if (e) e.preventDefault();
		this.setState({ isOpen: false });
	}

	handleOverlayClick(e) {
		if (this.options.closeOnOutsideClick) {
			this.close(e);
		}
	}

	handlePopState() {
		const isInUrl = this._isHash(this.bottomSheetId);
		if (this.state.isOpen && !isInUrl) {
			this.setState({ isOpen: false });
		} else if (!this.state.isOpen && isInUrl) {
			this.setState({ isOpen: true });
		}
	}

	handleDrawerResize(entries) {
		const entry = entries[0];
		this.dragState.drawerHeight = entry.borderBoxSize ? entry.borderBoxSize[0].blockSize : entry.contentRect.height;

		// Extract CSS variables during resize/mount so physics adapt to media queries off the hot path
		this.measure(() => {
			if (this.options.scaleBackground && this.wrapper) {
				const style = window.getComputedStyle(this.wrapper);
				const scale = parseFloat(style.getPropertyValue("--bs-scale"));
				if (!isNaN(scale)) this.physics.scale = scale;

				const radius = parseFloat(style.getPropertyValue("--bs-radius"));
				if (!isNaN(radius)) this.physics.radius = radius;

				const offset = parseFloat(style.getPropertyValue("--bs-offset"));
				if (!isNaN(offset)) this.physics.offset = offset;
			}
			if (this.ref.overlay) {
				const style = window.getComputedStyle(this.ref.overlay);
				const opacity = parseFloat(style.getPropertyValue("--bs-opacity"));
				if (!isNaN(opacity)) this.physics.opacity = opacity;
			}
		});
	}

	_getComputedTranslateY(element) {
		const style = window.getComputedStyle(element);
		if (style.transform && style.transform !== "none") {
			const matrix = new (window.DOMMatrix || window.WebKitCSSMatrix)(style.transform);
			return matrix.m42;
		}
		return 0;
	}

	handlePointerDown(e) {
		// Only the primary button: the browser may never report that another one was released over its context menu
		if (e.button !== 0) return;

		// Ignore interactive elements so they can be clicked normally
		if (e.target.closest("button, a, input, textarea, select, [data-bottom-sheet-no-drag]")) return;

		// Ignore multi-touch: if we are already dragging with another finger
		if (this.dragState.activePointerId !== null && this.dragState.activePointerId !== e.pointerId) return;

		// Check if we are interacting with scrollable content inside the drawer
		if (this.ref.scrollable && this.ref.scrollable.contains(e.target)) {
			// Only allow dragging if scrolled to the absolute top, just like iOS
			if (this.ref.scrollable.scrollTop > 0) {
				return;
			}
		}

		this._endDrag();
		this.dragState.activePointerId = e.pointerId;

		// Queue DOM read in next animation frame to prevent forced layout
		this.dragStart = this.measure(() => {
			const currentY = this._getComputedTranslateY(this.ref.drawer);

			this.dragState.isDragging = true;
			this.dragState.startY = e.clientY - currentY;
			this.dragState.currentY = currentY;
			this.dragState.lastY = e.clientY;
			this.dragState.lastTime = e.timeStamp;
			this.dragState.velocity = this.dragState.velocityWeight = 0;

			this.setState({ isDragging: true });

			// Freeze the drawer exactly where it is mid-animation
			this.mutate(() => {
				if (this.ref.drawer) {
					this.ref.drawer.style.transform = `translateY(${currentY}px)`;
				}
				if (this.ref.overlay) {
					const progress = currentY / this.dragState.drawerHeight;
					const opacity = this.physics.opacity - progress * this.physics.opacity;
					this.ref.overlay.style.opacity = Math.min(Math.max(0, opacity), 1).toFixed(3);
				}
				if (this.isBackgroundScaled) {
					const progress = currentY / this.dragState.drawerHeight;
					const scaleDiff = 1 - this.physics.scale;
					const scale = this.physics.scale + progress * scaleDiff;
					const radius = this.physics.radius - progress * this.physics.radius;
					const yOffset = this.physics.offset - progress * this.physics.offset;
					this.wrapper.style.transform = `scale(${Math.min(scale, 1)}) translateY(calc(env(safe-area-inset-top) + ${Math.max(yOffset, 0)}px))`;
					this.wrapper.style.borderRadius = `${Math.max(radius, 0)}px`;
				}
			});
		});

		this.ref.drawer.setPointerCapture(e.pointerId);
		this.dragListeners = [
			this.listen(this.ref.drawer, "pointermove", this.handlePointerMove),
			this.listen(this.ref.drawer, "pointerup", this.handlePointerUp),
			this.listen(this.ref.drawer, "pointercancel", this.handlePointerUp),
			// Otherwise the browser takes over if the mouse is on an image or on selected text
			this.listen(this.ref.drawer, "dragstart", (e) => e.preventDefault()),
		];
	}

	/** Stops listening to the pointer. The caller decides what becomes of the sheet. */
	_endDrag() {
		gia.clear(this.dragStart);
		this.dragListeners.forEach((remove) => remove());
		this.dragListeners = [];
		this.dragState.isDragging = false;
		this.dragState.activePointerId = null;
	}

	handlePointerMove(e) {
		if (!this.dragState.isDragging || e.pointerId !== this.dragState.activePointerId) return;

		let deltaY = e.clientY - this.dragState.startY;

		// Dampen the drag if pulling upwards past the top (rubber-banding)
		if (deltaY < 0) {
			deltaY = deltaY * this.options.dampTop;
		}

		// Calculate velocity using sub-millisecond precise e.timeStamp for high refresh rate monitors
		const now = e.timeStamp;
		const dt = now - this.dragState.lastTime;
		if (dt > 0) {
			// Averaged over the last ~40ms: on a fast display a single event covers only a pixel or two,
			// far too little to tell the speed. handlePointerUp() divides by the weight.
			const keep = Math.exp(-dt / 40);
			this.dragState.velocity = this.dragState.velocity * keep + ((e.clientY - this.dragState.lastY) / dt) * (1 - keep);
			this.dragState.velocityWeight = this.dragState.velocityWeight * keep + 1 - keep;
		}
		this.dragState.lastY = e.clientY;
		this.dragState.lastTime = now;
		this.dragState.currentY = deltaY;

		// We use this.mutate to schedule DOM writes safely in the next animation frame
		this.mutate(() => {
			if (this.ref.drawer) {
				// We apply transform directly instead of CSS variables for maximum performance
				this.ref.drawer.style.transform = `translateY(${Math.max(deltaY, -this.dragState.drawerHeight * 0.2)}px)`;
			}

			// Adjust overlay opacity based on drag distance (works for both pulling up and down)
			if (this.ref.overlay) {
				const progress = deltaY / this.dragState.drawerHeight;
				const opacity = this.physics.opacity - progress * this.physics.opacity;
				this.ref.overlay.style.opacity = Math.min(Math.max(0, opacity), 1).toFixed(3);
			}

			if (this.isBackgroundScaled) {
				const progress = deltaY / this.dragState.drawerHeight;
				const scaleDiff = 1 - this.physics.scale;
				const scale = this.physics.scale + progress * scaleDiff;
				const radius = this.physics.radius - progress * this.physics.radius;
				const yOffset = this.physics.offset - progress * this.physics.offset;
				this.wrapper.style.transform = `scale(${Math.min(scale, 1)}) translateY(calc(env(safe-area-inset-top) + ${Math.max(yOffset, 0)}px))`;
				this.wrapper.style.borderRadius = `${Math.max(radius, 0)}px`;
			}
		});
	}

	handlePointerUp(e) {
		if (e.pointerId !== this.dragState.activePointerId) return;

		const { isDragging } = this.dragState;
		this._endDrag();
		this.ref.drawer.releasePointerCapture(e.pointerId);

		// A quick tap is over before the next frame, in which the drag would have begun
		if (!isDragging) return;

		this.setState({ isDragging: false });

		const draggedRatio = this.dragState.currentY / this.dragState.drawerHeight;
		// Not a flick if the pointer was held still before it was released
		const wasMoving = e.timeStamp - this.dragState.lastTime < 100;
		const isFastFlick = wasMoving && this.dragState.velocity > this.options.velocityThreshold * this.dragState.velocityWeight;
		const isDraggedFarEnough = draggedRatio > this.options.closeThreshold;

		if (this.dragState.currentY > 0 && (isFastFlick || isDraggedFarEnough)) {
			// Threshold crossed, close the drawer
			this.setState({ isOpen: false });
		} else {
			// Snap back to open state
			this.mutate(() => {
				if (this.ref.drawer) this.ref.drawer.style.transform = "";
				if (this.ref.overlay) {
					this.ref.overlay.style.opacity = "";
				}

				if (this.isBackgroundScaled) {
					this.wrapper.style.transform = "";
					this.wrapper.style.borderRadius = "";
				}
			});
		}
	}

	stateChange(changes) {
		if ("isDragging" in changes) {
			// Before anything else: moving the focus below makes the browser calculate the styles, and without
			// the transitions the sheet would close at once. What the drag has set is removed in the next frame.
			const transition = changes.isDragging ? "none" : "";
			if (this.ref.drawer) this.ref.drawer.style.transition = transition;
			if (this.ref.overlay) this.ref.overlay.style.transition = transition;
			if (this.isBackgroundScaled) this.wrapper.style.transition = transition;
		}

		if ("isOpen" in changes) {
			const { isOpen } = changes;

			if (isOpen) {
				this.activeElementBeforeOpen = document.activeElement;
				this.isPageLocked = true;
				this._getOpenOverlays().set(this, this.options.preventScroll);
				this.element.inert = false;
				this.isBackgroundScaled =
					this.options.scaleBackground && !!this.wrapper && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

				if (this.options.preventScroll) {
					// Lock background scrolling (works natively and stops Lenis)
					document.body.style.overflow = "hidden";
				}

				// One frame later, when the drawer is already moving
				this.mutate(() => {
					if (!this.isPageLocked) return; // Closed again in the meantime

					if (this.wrapper) {
						// Traps focus and screen readers in drawer. This recalculates the styles of the
						// whole page, which takes several frames on a large one.
						this.wrapper.setAttribute("inert", "");
					}
					if (this.ref.drawer) this.ref.drawer.focus();
					this._setExpanded(true);

					if (this.options.preventScroll && window.lenis) window.lenis.stop();

					if (this.isBackgroundScaled) {
						this.wrapper.style.transformOrigin = `center ${window.scrollY}px`;
						this.wrapper.setAttribute("data-bottom-sheet-scaled", "true");
					}

					if (this.options.trapBackButton && this.bottomSheetId && !this._isHash(this.bottomSheetId)) {
						history.pushState({ giaBottomSheetOpen: this.bottomSheetId }, "", `#${this.bottomSheetId}`);
					}
				});
			} else {
				this._unlockPage();

				this.mutate(() => {
					if (this.options.trapBackButton && this._isHash(this.bottomSheetId)) {
						if (history.state && history.state.giaBottomSheetOpen === this.bottomSheetId) {
							history.back();
						} else {
							const urlWithoutHash = window.location.pathname + window.location.search;
							history.replaceState(null, "", urlWithoutHash || "#");
						}
					}
				});

				if (this.activeElementBeforeOpen) {
					this.activeElementBeforeOpen.focus();
					this.activeElementBeforeOpen = null;
				}
			}
		}
	}
}

gia.register(BottomSheet, { priority: -100 });
