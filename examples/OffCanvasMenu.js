class OffCanvasMenu extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			preventScroll: true,
			mainContentSelector: "main",
			skipSwupAnimation: false,
			closeOnEscape: true,
			closeOnOutsideClick: true,
			trapBackButton: true,
		};

		this.setState({
			isOpen: false,
		});

		this.ref = {
			closeButtons: [],
		};

		this.menuId = this.element.id;
		// Remove functions of the listeners that are only needed while the menu is open
		this.openListeners = [];
		this.triggers = this.menuId ? document.querySelectorAll(`[data-offcanvas-target="${this.menuId}"]`) : [];
	}

	mount() {
		for (let i = 0; i < this.triggers.length; i++) {
			this.listen(this.triggers[i], "click", this.handleTriggerClick);
		}

		for (let i = 0; i < this.ref.closeButtons.length; i++) {
			this.listen(this.ref.closeButtons[i], "click", this.handleCloseClick);
			if (!this.ref.closeButtons[i].hasAttribute("aria-label")) {
				this.ref.closeButtons[i].setAttribute("aria-label", "Close menu");
			}
		}

		if (window.swup) {
			window.swup.hooks.on("animation:out:start", this.handleSwupOut);
			window.swup.hooks.on("visit:start", this.handleSwupVisitStart);
			window.swup.hooks.on("content:replace", this.handleSwupContentReplace);
		}

		if (history.state && history.state.giaOffCanvasMenuOpen) {
			const state = { ...history.state };
			delete state.giaOffCanvasMenuOpen;
			history.replaceState(state, "");
		}

		let shouldBeOpen = this.element.classList.contains("is-open");

		this.mutate(() => {
			for (let i = 0; i < this.triggers.length; i++) {
				const trigger = this.triggers[i];
				if (this.menuId) {
					trigger.setAttribute("aria-controls", this.menuId);
				}
				if (!trigger.hasAttribute("aria-expanded")) {
					trigger.setAttribute("aria-expanded", this.state.isOpen ? "true" : "false");
				}
			}

			if (!shouldBeOpen) {
				this.element.inert = true;
			}
		});

		if (shouldBeOpen) {
			this.setState({ isOpen: true });
		}
	}

	unmount() {
		if (window.swup) {
			window.swup.hooks.off("animation:out:start", this.handleSwupOut);
			window.swup.hooks.off("visit:start", this.handleSwupVisitStart);
			window.swup.hooks.off("content:replace", this.handleSwupContentReplace);
		}

		// Destroyed while open, e.g. because the page content was swapped
		this._hideAndUnlockPage();
	}

	handleTriggerClick(e) {
		e.preventDefault();
		this.setState({ isOpen: !this.state.isOpen });
	}

	handleCloseClick(e) {
		e.preventDefault();
		this.setState({ isOpen: false });
	}

	handleDocumentClick(e) {
		if (this.options.closeOnOutsideClick && !this.element.contains(e.target)) {
			let isTriggerClick = false;
			for (let i = 0; i < this.triggers.length; i++) {
				if (this.triggers[i].contains(e.target)) {
					isTriggerClick = true;
					break;
				}
			}

			if (!isTriggerClick) {
				this.setState({ isOpen: false });
			}
		}
	}

	handleKeyDown(e) {
		if (this.options.closeOnEscape && e.key === "Escape") {
			this.setState({ isOpen: false });
		}
	}

	handleSwupOut() {
		if (this.state.isOpen) {
			this.setState({ isOpen: false });
		}
	}

	handleSwupVisitStart(visit) {
		if (
			this.state.isOpen &&
			this.options.skipSwupAnimation &&
			visit.trigger &&
			visit.trigger.el &&
			this.element.contains(visit.trigger.el)
		) {
			visit.animation.animate = false;
			visit.giaCloseOffCanvasMenu = true;
		}
	}

	handleSwupContentReplace(visit) {
		if (visit.giaCloseOffCanvasMenu) {
			this.setState({ isOpen: false });
		}
	}

	handlePopState() {
		if (this.state.isOpen) {
			this.setState({ isOpen: false });
		}
	}

	stateChange(stateChanges) {
		if ("isOpen" in stateChanges) {
			if (stateChanges.isOpen) {
				this._openMenu();
			} else {
				this._closeMenu();
			}
		}
	}

	_getMainContent() {
		const mainContent = document.querySelector(this.options.mainContentSelector);
		// `inert` also applies to everything inside, so a menu placed inside the main content would disable itself
		return mainContent && !mainContent.contains(this.element) ? mainContent : null;
	}

	_setExpanded(isExpanded) {
		for (let i = 0; i < this.triggers.length; i++) {
			this.triggers[i].setAttribute("aria-expanded", isExpanded ? "true" : "false");
		}
	}

	_openMenu() {
		const mainContent = (this.mainContent = this._getMainContent());
		this.isPageLocked = true;

		// stateChange() already runs in the mutate phase: another this.mutate() would only add a frame of delay
		this._setExpanded(true);
		this.element.classList.add("is-open");
		this.element.setAttribute("aria-hidden", "false");
		this.element.inert = false;

		document.documentElement.classList.add("off-canvas-menu-open");

		if (mainContent) {
			// Recalculates the styles of the whole main content, which takes several frames on a large page.
			// One frame later the menu is already sliding in, and doesn't have to wait for it.
			this.mutate(() => {
				if (this.isPageLocked) mainContent.inert = true;
			});
		}

		setTimeout(() => {
			if (!this.state.isOpen) return;
			this.openListeners.push(
				this.listen(document, "click", this.handleDocumentClick),
				this.listen(document, "keydown", this.handleKeyDown),
			);
		}, 0);

		if (this.options.preventScroll && window.lenis) {
			window.lenis.stop();
		}

		if (this.options.trapBackButton) {
			history.pushState({ giaOffCanvasMenuOpen: true }, "");
			this.openListeners.push(this.listen(window, "popstate", this.handlePopState));
		}
	}

	/** Hides the menu and gives the page back. Does nothing if the menu isn't open. */
	_hideAndUnlockPage() {
		if (!this.isPageLocked) return;
		this.isPageLocked = false;

		const { element, mainContent } = this;
		const activeEl = document.activeElement;
		const isActiveInside = element.contains(activeEl);

		if (isActiveInside) {
			activeEl.blur();
		}

		this._setExpanded(false);
		element.classList.remove("is-open");
		element.setAttribute("aria-hidden", "true");
		element.inert = true;

		document.documentElement.classList.remove("off-canvas-menu-open");

		if (mainContent) {
			// One frame later, like in _openMenu(). Not this.mutate(): that is skipped once the menu is
			// destroyed, but the page must be unlocked anyway
			gia.mutate(() => {
				if (!this.isPageLocked) mainContent.inert = false;
			});
		}

		if (this.options.preventScroll && window.lenis) {
			window.lenis.start();
		}
	}

	_closeMenu() {
		this._hideAndUnlockPage();

		this.openListeners.forEach((remove) => remove());
		this.openListeners = [];

		if (this.options.trapBackButton) {
			if (history.state && history.state.giaOffCanvasMenuOpen) {
				history.back();
			}
		}
	}
}

gia.register(OffCanvasMenu);

/*
========================================
EXPECTED HTML
========================================

<header class="site-header">
  <button data-offcanvas-target="main-menu" aria-label="<?= __('Open menu', 'anweb') ?>" aria-expanded="false" aria-controls="main-menu">
    <svg aria-hidden="true" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg" width="24" height="16">
      <path stroke="currentColor" stroke-width="2" d="M0 1h48" />
      <path stroke="currentColor" stroke-width="2" d="M0 16h48" />
      <path stroke="currentColor" stroke-width="2" d="M0 31h48" />
    </svg>
  </button>
</header>

<div
	data-component="OffCanvasMenu"
	id="off-canvas-menu"
	role="dialog"
	aria-modal="true"
	aria-label="<?= __('Main Navigation', 'anweb') ?>"
	aria-hidden="true">
	<div class="inner-container">
		<button data-ref="closeButtons" aria-label="<?= __('Close menu', 'anweb') ?>">Close</button>
		<nav aria-label="<?= __('Primary', 'anweb') ?>">
			<?php wp_nav_menu(array(
				'menu' => 'off-canvas-menu',
				'theme_location' => 'off-canvas-menu',
				'container' => false,
			)) ?>
		</nav>
	</div>
</div>

<main id="main-content">
</main>

========================================
SUGGESTED SCSS
========================================


html.off-canvas-menu-open {
  body {
    overflow: hidden;
  }
}

#off-canvas-menu {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  max-width: 400px;
  height: 100vh;
  margin: 0;
  padding-top: var(--header-height);
  background: white;
  z-index: 90;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
  transform: translateX(-100%);
  visibility: hidden;
  // Only the transform is animated, so the browser can run it without the main thread.
  // The visibility switches once: right away when opening, after the animation when closing.
  transition: transform 0.4s ease, visibility 0s 0.4s;

  // It fades in and out at its place instead of sliding
  @media (prefers-reduced-motion: reduce) {
    transform: none;
    opacity: 0;
    transition: opacity 0.4s ease, visibility 0s 0.4s;
  }

  &.is-open {
    transform: translateX(0);
    opacity: 1;
    visibility: visible;
    transition-delay: 0s;
  }

  .inner-container {
    padding: 2rem;
    height: 100%;
    overflow-y: auto;
  }
}
*/
