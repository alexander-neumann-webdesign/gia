class Accordion extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			closeOthers: false, // If true, only one accordion item can be open at a time within the same group
			group: null, // Optional group name for cross-container closeOthers
			icon: "plus", // 'plus', 'arrow', or 'none'
			animationDuration: 500, // Matches the CSS transition duration for WAAPI fallback
		};

		this.ref = {
			summary: null, // Optional: if you specifically want to reference the summary
			title: null, // For WAAPI fallback: the <summary> element
			contentWrapper: null, // For WAAPI fallback: the content wrapper inside <details>
		};

		this.isDetails = this.element instanceof HTMLDetailsElement;
		if (!this.isDetails) {
			console.warn("Accordion: Component should be attached to a <details> element.");
		}

		// Feature detect native modern CSS support
		this.supportsNativeAnimation = CSS.supports("interpolate-size", "allow-keywords");
		this.animation = null;

		// Initial state
		this.setState({
			isOpen: this.element.hasAttribute("open"),
			isClosing: false,
			isExpanding: false,
		});

	}

	getIconSvg(iconType) {
		if (iconType === "plus") {
			return `
				<svg class="accordion-icon accordion-icon--plus" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<line x1="12" y1="5" x2="12" y2="19" class="vertical-line"></line>
					<line x1="5" y1="12" x2="19" y2="12" class="horizontal-line"></line>
				</svg>
			`;
		} else if (iconType === "arrow") {
			return `
				<svg class="accordion-icon accordion-icon--arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<polyline points="6 9 12 15 18 9"></polyline>
				</svg>
			`;
		}
		return "";
	}

	mount() {
		if (!this.isDetails) return;

		// Cache DOM elements to prevent querying during interaction
		this._summaryEl = this.ref.title || this.element.querySelector("summary");
		this._contentEl = this.ref.contentWrapper || this.element.querySelector(".content");

		// Inject icon into summary if not present and icon !== 'none'
		if (this._summaryEl && this.options.icon !== "none") {
			if (!this._summaryEl.querySelector(".accordion-icon")) {
				this._summaryEl.insertAdjacentHTML("beforeend", this.getIconSvg(this.options.icon));
			}
		}

		// Event listeners (methods are bound automatically, and the listeners are removed on destroy)
		this.listen("toggle", this.handleToggle);
		this.observeResize(this.element, this.handleResize);

		// If no native support, intercept clicks to use WAAPI
		if (!this.supportsNativeAnimation && this._summaryEl) {
			this.listen(this._summaryEl, "click", this.handleClick);
		}

		if (this.options.closeOthers) {
			this.listen(window, "accordion:open", this.handleAccordionOpen);
		}

		if (this.options.closeOthers && this.supportsNativeAnimation && !this.element.name) {
			// The browser closes the other items itself, in the same frame in which this one opens
			this.element.name = this._getGroupName();
			this._hasOwnName = true;
		}

		// Initial state based on URL hash or DOM
		let shouldBeOpen = this.element.open;

		if (this._isHash(this.element.id)) {
			shouldBeOpen = true;

			// Optional: Scroll to the element if requested by hash
			setTimeout(this.scrollToElement, 100);
		}

		if (this.element.id && window.swup) {
			try {
				window.swup.hooks.on("page:view", this.maybeStartOpened);
			} catch (err) {}
		}

		this.setState({ isOpen: shouldBeOpen });
	}

	maybeStartOpened() {
		if (this._isHash(this.element.id)) {
			if (!this.state.isOpen) {
				if (this.supportsNativeAnimation) {
					this.setState({ isOpen: true });
				} else {
					this.expand();
				}

				setTimeout(this.scrollToElement, 100);
			}
		}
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

	_prefersReducedMotion() {
		return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	scrollToElement() {
		// Destroyed in the meantime
		if (!this.element) return;
		this.element.scrollIntoView({ behavior: this._prefersReducedMotion() ? "auto" : "smooth" });
	}

	unmount() {
		if (this.element.id && window.swup) {
			try {
				window.swup.hooks.off("page:view", this.maybeStartOpened);
			} catch (err) {}
		}

		this._stopAnimation();

		if (this._hasOwnName) {
			this.element.removeAttribute("name");
		}
	}

	_getGroupName() {
		if (this.options.group) return `accordion-${this.options.group}`;

		// Without an explicit group, items with the same parent belong together
		const names = (Accordion._parentNames ||= new WeakMap());
		const parent = this.element.parentElement;
		if (!names.has(parent)) {
			names.set(parent, `accordion-parent-${(Accordion._parentCount = (Accordion._parentCount || 0) + 1)}`);
		}
		return names.get(parent);
	}

	handleToggle(event) {
		// Only update state if it doesn't match the element's actual state
		if (this.state.isOpen !== this.element.open) {
			this.setState({ isOpen: this.element.open });

			// Trigger a globally debounced layout refresh to update Parallax/ScrollTrigger
			Accordion.refreshGlobalLayout();
		}
	}

	handleClick(event) {
		event.preventDefault();

		if (this.state.isClosing || !this.element.open) {
			this.expand();
		} else if (this.state.isExpanding || this.element.open) {
			this.shrink();
		}
	}

	shrink() {
		this._animateHeight(false);
	}

	expand() {
		this._animateHeight(true);
		this._closeOthers();
	}

	/** Opens or closes from the current height, which may be in the middle of an animation. */
	_animateHeight(open) {
		if (this._prefersReducedMotion()) {
			this._stopAnimation();
			this.onAnimationFinish(open);
			return;
		}

		const { element } = this;
		const startHeight = element.offsetHeight;

		// Everything in one go: the layout is calculated once more for the final height, but the
		// animation starts in the frame of the click instead of two frames later
		this._stopAnimation();
		element.style.overflow = "hidden";
		if (open) element.open = true;
		const endHeight = open ? element.offsetHeight : this._summaryEl ? this._summaryEl.offsetHeight : 0;

		this.setState({ isClosing: !open, isExpanding: open });

		this.animation = element.animate(
			{ height: [`${startHeight}px`, `${endHeight}px`] },
			{ duration: this.options.animationDuration, easing: "ease" },
		);
		this.animation.onfinish = () => this.onAnimationFinish(open);
	}

	_stopAnimation() {
		if (!this.animation) return;
		this.animation.onfinish = null;
		this.animation.cancel();
		this.animation = null;
	}

	onAnimationFinish(open) {
		this.animation = null;
		this.element.open = open;
		this.element.style.overflow = "";
		this.setState({
			isClosing: false,
			isExpanding: false,
			isOpen: open,
		});

		Accordion.refreshGlobalLayout();
	}

	/** Tells the other items of the group to close. */
	_closeOthers() {
		if (!this.options.closeOthers) return;
		window.dispatchEvent(
			new CustomEvent("accordion:open", {
				detail: { instance: this, parent: this.element.parentElement, group: this.options.group },
			}),
		);
	}

	handleAccordionOpen(event) {
		const { instance, parent, group } = event.detail;

		if (instance === this || !this.state.isOpen || this.state.isClosing) return;

		let isSameGroup = false;
		if (this.options.group && group) {
			isSameGroup = this.options.group === group;
		} else if (parent && this.element.parentElement) {
			// Fallback to strict parent equality if no explicit group is set
			isSameGroup = parent === this.element.parentElement;
		}

		if (isSameGroup) {
			if (this.supportsNativeAnimation) {
				this.setState({ isOpen: false });
			} else {
				this.shrink();
			}
		}
	}

	stateChange(stateChanges) {
		// Already runs in the mutate phase: another this.mutate() would only add a frame of delay
		if ("isOpen" in stateChanges) {
			const { isOpen } = stateChanges;

			// Sync DOM if necessary
			if (this.element.open !== isOpen) {
				this.element.open = isOpen;
			}

			// The WAAPI fallback has already told them in expand()
			if (isOpen && !this.animation) this._closeOthers();
		}

		if ("isClosing" in stateChanges) {
			this.element.classList.toggle("is-closing", this.state.isClosing);
		}

		this.element.removeAttribute("data-is-open");
	}

	handleResize() {
		// Still opening or closing: wait until the height has settled. During the animation the refresh would
		// cost frames, and measure everything below at a position it doesn't stay at.
		if (Accordion._globalRefreshTimer) Accordion.refreshGlobalLayout();
	}

	static refreshGlobalLayout() {
		clearTimeout(Accordion._globalRefreshTimer);
		Accordion._globalRefreshTimer = setTimeout(() => {
			Accordion._globalRefreshTimer = null;
			window.dispatchEvent(new Event("resize"));
			if (window.ScrollTrigger) {
				window.ScrollTrigger.refresh();
			}
		}, 50); // Debounce concurrent accordion triggers
	}
}

gia.register(Accordion);

/**
 * Expected HTML Structure:
 *
 * <div itemscope="" itemtype="https://schema.org/FAQPage">
 *   <details data-component="Accordion" id="faq-1" itemscope="" itemprop="mainEntity" itemtype="https://schema.org/Question">
 *     <summary data-ref="title">
 *       <p itemprop="name">Lorem ipsum dolor sit amet?</p>
 *     </summary>
 *     <div class="content" data-ref="contentWrapper" itemscope="" itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">
 *       <div itemprop="text">
 *         <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
 *       </div>
 *     </div>
 *   </details>
 * </div>
 *
 * Suggested SCSS:
 *
 * // Ensure interpolate-size is available globally for parsers
 * :root {
 *   interpolate-size: allow-keywords;
 * }
 *
 * details[data-component="Accordion"] {
 *   @supports (interpolate-size: allow-keywords) {
 *     &::details-content {
 *       height: 0;
 *       opacity: 0;
 *       overflow: clip;
 *       display: block;
 *
 *       // Without it, the browser opens and closes the element at once
 *       @media (prefers-reduced-motion: no-preference) {
 *         transition: height 0.5s ease, opacity 0.5s ease, display 0.5s ease allow-discrete, content-visibility 0.5s ease allow-discrete;
 *       }
 *     }
 *   }
 *
 *   &[open]::details-content {
 *     height: auto;
 *     opacity: 1;
 *   }
 *
 *   summary {
 *     cursor: pointer;
 *     user-select: none;
 *     // Remove default marker if desired
 *     // list-style: none;
 *     // &::-webkit-details-marker { display: none; }
 *   }
 * }
 */
