class LightboxGallery extends gia.Component {
	constructor(element) {
		super(element);
		this.ref = {
			triggers: [],
		};
		this.options = {
			bgOpacity: 0.96,
			padding: { top: 48, bottom: 48, left: 12, right: 12 },
			showHideAnimationType: "zoom",
			showAnimationDuration: 360,
			hideAnimationDuration: 300,
			easing: "var(--ease-in-out, ease-in-out)",
			arrowPrevSVG: `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-arrow-left"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>`,
			arrowNextSVG: `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-arrow-right"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`,
			closeSVG: `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 33 33" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="1.29289" y1="32.2929" x2="30.2929" y2="3.29289" stroke="currentColor" stroke-width="3"/><line y1="-1" x2="41.0122" y2="-1" transform="matrix(-0.707107 -0.707107 -0.707107 0.707107 31 33)" stroke="currentColor" stroke-width="3"/></svg>`,
			zoomSVG: ``,
		};
		this.photoswipe = null; //stores photoswipe instance
		this.loading = null; // Promise, once PhotoSwipe is being loaded
	}

	mount() {
		if (!this.ref.triggers || this.ref.triggers.length === 0) {
			this.ref.triggers = this.element.querySelectorAll("[data-lightbox]");
		}

		if (history.state && history.state.pswpOpen) {
			const state = { ...history.state };
			delete state.pswpOpen;
			history.replaceState(state, "");
		}

		// PhotoSwipe isn't needed by visitors who only pass by. It is loaded once the mouse, a finger or the focus gets to
		// the gallery, so in most cases it is there before the click.
		this.listen("pointerover", this.load, { once: true, passive: true });
		this.listen("focusin", this.load, { once: true });
		this.listen("click", this.handleClick);

		// Swup integration: cleanup on page transition
		if (typeof window.swup !== "undefined" && window.swup.hooks) {
			window.swup.hooks.on("animation:out:start", this.handleSwupOut);
		}
	}

	/** Loads PhotoSwipe and connects it to the gallery. Can be called more than once. */
	load() {
		this.loading ||= Promise.all([
			this.loadScript("photoswipe-lightbox-js", "PhotoSwipeLightbox"),
			this.loadScript("photoswipe-js", "PhotoSwipe"),
			this.loadStyle("photoswipe-css"),
		]).then(this.setUp).catch((error) => console.error("LightboxGallery: Failed to load PhotoSwipe.", error));
		return this.loading;
	}

	/** Opens the image that was clicked before PhotoSwipe was there. After that PhotoSwipe handles the clicks itself. */
	async handleClick(e) {
		// With one of these keys, the browser opens the link in a new tab or window
		if (this.photoswipe || this.hasOnlyLinks || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

		const index = [...this.ref.triggers].findIndex((trigger) => trigger.contains(e.target));
		if (index === -1) return;
		e.preventDefault();

		const click = (this.lastClick = { x: e.clientX, y: e.clientY });
		this.setState({ isLoading: true });
		await this.load();
		// Destroyed in the meantime, or another image was clicked
		if (!this.element || this.lastClick !== click) return;
		this.setState({ isLoading: false });

		if (this.photoswipe) {
			// The keyboard has no position
			this.photoswipe.loadAndOpen(index, { gallery: this.element }, click.x || click.y ? click : null);
		} else {
			this.hasOnlyLinks = true;
			this.ref.triggers[index].click();
		}
	}

	setUp() {
		if (!this.element) return; // Destroyed in the meantime

		this.photoswipe = new window.PhotoSwipeLightbox(
			Object.assign(
				{
					gallery: this.element,
					children: this.ref.triggers,
					pswpModule: window.PhotoSwipe,
				},
				this.options,
			),
		);

		new CustomObjectPosition(this.photoswipe);

		this.photoswipe.init();

		// Events
		this.photoswipe.on("beforeOpen", () => {
			this._getOpenOverlays().set(this, true);
			if (window.lenis) window.lenis.stop();
		});
		this.photoswipe.on("close", this.unlockPage);

		// The history entry only needs watching while the lightbox is open
		let removePopState = () => {};
		this.photoswipe.on("beforeOpen", () => {
			history.pushState({ pswpOpen: true }, "");
			removePopState = this.listen(window, "popstate", this.handlePopState);
		});

		this.photoswipe.on("close", () => {
			removePopState();
			if (history.state && history.state.pswpOpen) {
				history.back();
			}
		});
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

	/** Does nothing if the lightbox isn't open. */
	unlockPage() {
		if (!this._getOpenOverlays().delete(this) || this._isScrollPrevented()) return;
		// Left to the lightbox by an overlay that was closed below it
		document.body.style.overflow = "";
		if (window.lenis) window.lenis.start();
	}

	handlePopState() {
		if (this.photoswipe && this.photoswipe.pswp && this.photoswipe.pswp.isOpen) {
			this.photoswipe.pswp.close();
		}
	}

	handleSwupOut() {
		if (this.photoswipe) {
			this.photoswipe.destroy();
			this.photoswipe = null;
		}
	}

	unmount() {
		if (typeof window.swup !== "undefined" && window.swup.hooks) {
			// Try to remove the hook listener (swup handles off with same args)
			window.swup.hooks.off("animation:out:start", this.handleSwupOut);
		}

		if (this.photoswipe) {
			this.photoswipe.destroy();
			this.photoswipe = null;
		}

		// Failsafe: Ensure smooth scrolling is re-enabled if unmounted abruptly
		this.unlockPage();
	}

	stateChange(stateChanges) {}
}

class CustomObjectPosition {
	constructor(lightbox) {
		lightbox.addFilter("thumbBounds", (thumbBounds, itemData) => {
			const imageElement = itemData.element?.querySelector("img");
			// Without data-cropped there is no innerRect: the whole thumbnail is visible
			if (!imageElement || !thumbBounds?.innerRect) return thumbBounds;

			const imageHolderAreaRect = itemData.element.getBoundingClientRect();
			const imageAreaRect = imageElement.getBoundingClientRect();
			const imageProperties = getComputedStyle(imageElement);
			const objectPosition = imageProperties.getPropertyValue("object-position") || "50% 50%";

			const [positionX = "50%", positionY = "50%"] = objectPosition.split(" ");

			const fillZoomLevel = thumbBounds.w / itemData.width;

			if (positionX !== "50%") {
				const offsetX = this.getCroppedBoundsOffset(positionX, itemData.width, imageAreaRect.width, fillZoomLevel);
				thumbBounds.x = imageAreaRect.left + offsetX;
				thumbBounds.innerRect.x = offsetX;
			}

			if (positionY !== "50%") {
				const offsetY = this.getCroppedBoundsOffset(positionY, itemData.height, imageAreaRect.height, fillZoomLevel);
				thumbBounds.y = imageAreaRect.top + offsetY;
				thumbBounds.innerRect.y = offsetY;
			}

			// An absolutely positioned image can be larger than the visible area, and moved in it by a parallax
			// (see ImageHolder). The rects include every kind of offset: top, translate and transform.
			if (!isNaN(parseFloat(imageProperties.top))) {
				thumbBounds.innerRect.x += imageAreaRect.left - imageHolderAreaRect.left;
				thumbBounds.innerRect.y += imageAreaRect.top - imageHolderAreaRect.top;
				thumbBounds.innerRect.w = imageHolderAreaRect.width;
				thumbBounds.innerRect.h = imageHolderAreaRect.height;
			}

			return thumbBounds;
		});
	}

	getCroppedBoundsOffset(position, imageSize, thumbSize, zoomLevel) {
		const float = parseFloat(position);
		return position.includes("%") ? ((thumbSize - imageSize * zoomLevel) * float) / 100 : float;
	}
}

gia.register(LightboxGallery, { priority: -50 });
