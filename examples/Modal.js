class Modal extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			preventScroll: true,
			closeOnEscape: true,
			closeOnOutsideClick: true,
			trapBackButton: true,
		};

		this.ref = {
			closeButton: [], // Looks for [data-ref="closeButton"]
		};


		this.setState({
			isOpen: false,
		});

		this.isDialog = this.element instanceof HTMLDialogElement;
		if (!this.isDialog) {
			console.warn("Modal: Component should be attached to a <dialog> element.");
		}

		this.modalId = this.element.id;
		this.triggers = this.modalId ? document.querySelectorAll(`[data-modal-target="${this.modalId}"]`) : [];
	}

	mount() {
		if (!this.isDialog) return;

		// Attach events to triggers
		for (let i = 0; i < this.triggers.length; i++) {
			const trigger = this.triggers[i];
			this.listen(trigger, "click", this.handleTriggerClick);

			// Accessibility: set aria-controls and initial aria-expanded state
			if (this.modalId) {
				trigger.setAttribute("aria-controls", this.modalId);
			}
			if (!trigger.hasAttribute("aria-expanded")) {
				trigger.setAttribute("aria-expanded", this.state.isOpen ? "true" : "false");
			}
		}

		// Attach events to close buttons from refs
		const buttons = this.ref.closeButton;
		for (let i = 0; i < buttons.length; i++) {
			this.listen(buttons[i], "click", this.handleCloseClick);
			if (!buttons[i].hasAttribute("aria-label")) {
				buttons[i].setAttribute("aria-label", "Close modal");
			}
		}

		// Attach backdrop click
		this.listen("click", this.handleBackdropClick);

		// Listen for native close event
		this.listen("close", this.handleNativeClose);
		this.listen("cancel", this.handleNativeCancel);

		// Swup integration: Force close on page transition to avoid dangling modals
		if (window.swup) {
			window.swup.hooks.on("animation:out:start", this.handleSwupOut);
		}

		if (this.options.trapBackButton) {
			this.listen(window, "popstate", this.handlePopState);
		}

		// Initial state based on URL hash or DOM
		if (this.element.hasAttribute("open") || this._isHash(this.modalId)) {
			this.setState({ isOpen: true });
		}
	}

	unmount() {
		if (window.swup && this.handleSwupOut) {
			window.swup.hooks.off("animation:out:start", this.handleSwupOut);
		}

		if (!this.isDialog) return;

		// Destroyed while open, e.g. because the page content was swapped: an open modal dialog blocks the
		// page, and nothing could close it anymore. Not this.mutate(): that is skipped after a destroy.
		const { element } = this;
		gia.mutate(() => {
			if (element.open) {
				element.removeAttribute("data-is-closing");
				element.close();
			}
			this._setExpanded(false);
			this._unlockScroll();
		});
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

	_setExpanded(isExpanded) {
		for (let i = 0; i < this.triggers.length; i++) {
			this.triggers[i].setAttribute("aria-expanded", isExpanded ? "true" : "false");
		}
	}

	_lockScroll() {
		if (!this.options.preventScroll) return;
		this.isScrollLocked = true;
		document.body.style.overflow = "hidden";

		// Lenis integration: Stop smooth scrolling
		if (window.lenis) {
			window.lenis.stop();
		}
	}

	_unlockScroll() {
		if (!this.isScrollLocked) return;
		this.isScrollLocked = false;
		document.body.style.overflow = "";

		// Lenis integration: Resume smooth scrolling
		if (window.lenis) {
			window.lenis.start();
		}
	}

	handleTriggerClick(e) {
		e.preventDefault();
		this.setState({ isOpen: true });
	}

	handleCloseClick(e) {
		e.preventDefault();
		this.setState({ isOpen: false });
	}

	handleNativeClose() {
		if (this.state.isOpen) {
			this.setState({ isOpen: false });
		}
	}

	handleNativeCancel(e) {
		if (!this.options.closeOnEscape) {
			e.preventDefault();
			return;
		}
		if (!CSS.supports("transition-behavior", "allow-discrete")) {
			e.preventDefault();
			this.setState({ isOpen: false });
		}
	}

	handleBackdropClick(event) {
		if (this.options.closeOnOutsideClick && event.target === this.element) {
			this.setState({ isOpen: false });
		}
	}

	handleSwupOut() {
		if (this.state.isOpen) {
			this.setState({ isOpen: false });
		}
	}

	handlePopState() {
		const isInUrl = this._isHash(this.modalId);
		if (this.state.isOpen && !isInUrl) {
			this.setState({ isOpen: false });
		} else if (!this.state.isOpen && isInUrl) {
			this.setState({ isOpen: true });
		}
	}

	stateChange(stateChanges) {
		if ("isOpen" in stateChanges) {
			const { isOpen } = stateChanges;

			// Already runs in the mutate phase: another this.mutate() would only add a frame of delay
			// Accessibility: update aria-expanded on triggers
			this._setExpanded(isOpen);

			if (isOpen) {
				if (!this.element.open) {
					this.element.showModal();
				}

				this._lockScroll();

				// Write modal ID to URL
				if (this.options.trapBackButton && this.modalId && !this._isHash(this.modalId)) {
					history.pushState({ giaModalOpen: this.modalId }, "", `#${this.modalId}`);
				}
			} else {
				if (this.element.open) {
					if (CSS.supports("transition-behavior", "allow-discrete")) {
						this.element.close();
					} else {
						this.element.setAttribute("data-is-closing", "true");
						// Assigned below, before either the event or the timeout can fire
						let removeTransitionEnd;
						const handleTransitionEnd = () => {
							this.mutate(() => {
								this.element.removeAttribute("data-is-closing");
								this.element.close();
							});
							removeTransitionEnd();
							clearTimeout(timeout);
						};
						const timeout = setTimeout(handleTransitionEnd, 500);
						removeTransitionEnd = this.listen("transitionend", handleTransitionEnd);
					}
				}

				this._unlockScroll();

				// Remove modal ID from URL
				if (this.options.trapBackButton && this._isHash(this.modalId)) {
					if (history.state && history.state.giaModalOpen === this.modalId) {
						history.back();
					} else {
						const urlWithoutHash = window.location.pathname + window.location.search;
						history.replaceState(null, "", urlWithoutHash || "#");
					}
				}
			}
		}
	}
}

gia.register(Modal, { priority: -50 });

/*
========================================
EXPECTED HTML
========================================

<!-- Triggers can be anywhere -->
<button data-modal-target="my-modal" aria-controls="my-modal" aria-expanded="false">Open Modal</button>

<!-- The modal itself -->
<dialog data-component="Modal" id="my-modal">
  <div class="modal-content">
    <h2>Modal Title</h2>
    <button data-ref="closeButton">Close</button>
  </div>
</dialog>

========================================
SUGGESTED SCSS
========================================

dialog[data-component="Modal"] {
  [data-ref="closeButton"]:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }

  // Center it via standard dialog rules, or custom
  margin: auto;
  inset: 0;
  border: none;
  border-radius: 8px;
  padding: 0;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);

  &::backdrop {
    background-color: rgba(0,0,0,0.5);
    backdrop-filter: blur(4px);

    transition: opacity 0.4s ease, backdrop-filter 0.4s ease, overlay 0.4s allow-discrete, display 0.4s allow-discrete;
    opacity: 0;
  }

  // How far it moves while it fades in and out
  --modal-shift: 10px;

  @media (prefers-reduced-motion: reduce) {
    --modal-shift: 0px;
  }

  // Modern discrete animation logic
  transition: opacity 0.4s ease, transform 0.4s ease, overlay 0.4s allow-discrete, display 0.4s allow-discrete;
  opacity: 0;
  transform: translateY(var(--modal-shift));

  &[open] {
    opacity: 1;
    transform: translateY(0);

    &::backdrop {
      opacity: 1;
    }
  }

  @starting-style {
    &[open] {
      opacity: 0;
      transform: translateY(var(--modal-shift));

      &::backdrop {
        opacity: 0;
      }
    }
  }

  &[data-is-closing="true"] {
    opacity: 0;
    transform: translateY(var(--modal-shift));

    &::backdrop {
      opacity: 0;
    }
  }
}
*/
