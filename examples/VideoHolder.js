class VideoHolder extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			playOnHover: false,
		};

		this.ref = {
			video: null, // looks for a single element with data-ref="video"
			playPauseButton: null, // optional play/pause button
		};

		this.setState({
			isPlaying: false,
			isManuallyPaused: false,
			isInViewport: false,
			isHovered: false,
			isFocused: false,
		});
	}

	mount() {
		if (!this.ref.video) {
			console.warn("VideoHolder: Missing element with data-ref='video'.");
			return;
		}

		if (!this.element.hasAttribute("tabindex") && this.ref.playPauseButton) {
			this.element.setAttribute("tabindex", "0");
		}

		if (this.ref.playPauseButton) {
			this.listen("keydown", this.handleKeyDown);
			this.listen(this.ref.playPauseButton, "click", this.togglePlay);
		}

		this.observeIntersection(this.element, this.handleIntersect, {
			rootMargin: "0px",
			threshold: 0.01,
		});

		this.listen(this.ref.video, "play", this.handleNativePlay);
		this.listen(this.ref.video, "pause", this.handleNativePause);
		this.setState({ isPlaying: !this.ref.video.paused });

		// Calls handleReducedMotion() right away, and again when the setting changes
		this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);

		if (this.options.playOnHover) {
			this.listen("mouseenter", this.handleMouseEnter);
			this.listen("mouseleave", this.handleMouseLeave);
			this.listen("focusin", this.handleFocusIn);
			this.listen("focusout", this.handleFocusOut);
		}

		if (window.swup) {
			window.swup.hooks.on("animation:out:start", this.handleSwupOut);
		}
	}

	unmount() {
		if (window.swup && this.handleSwupOut) {
			window.swup.hooks.off("animation:out:start", this.handleSwupOut);
		}
	}

	handleReducedMotion(prefersReducedMotion) {
		this.prefersReducedMotion = prefersReducedMotion;

		if (prefersReducedMotion) {
			this.ref.video.autoplay = false;
			if (!this.hasInteracted) this.setState({ isPlaying: false });
		} else if (!this.options.playOnHover) {
			// Load the video one screen early, so it can start as soon as it scrolls into view
			this.observeIntersection(this.element, this.handleNear, { rootMargin: "100% 0px 100% 0px", once: true });
			if (this.state.isInViewport && this.canAutoplay()) this.setState({ isPlaying: true });
		}
	}

	/** With prefers-reduced-motion the video never starts by itself, unless it was started with the button before. */
	canAutoplay() {
		return !this.state.isManuallyPaused && (!this.prefersReducedMotion || this.hasInteracted);
	}

	handleNear([entry]) {
		if (entry.isIntersecting && this.ref.video.preload !== "auto") {
			this.ref.video.preload = "auto";
		}
	}

	handleIntersect([entry]) {
		const changes = { isInViewport: entry.isIntersecting };

		// Changed together, so the video starts or stops with the next frame
		if (!entry.isIntersecting) {
			changes.isPlaying = false;
		} else if (!this.options.playOnHover && this.canAutoplay()) {
			changes.isPlaying = true;
		}

		this.setState(changes);
	}

	handleKeyDown(event) {
		if (event.key === " " || event.code === "Space") {
			event.preventDefault();
			if (!event.repeat) this.togglePlay();
		}
	}

	handleMouseEnter() {
		this.setState({ isHovered: true });
		// Without a button, hovering is the only way to play it
		if (this.canAutoplay() || !this.ref.playPauseButton) {
			this.setState({ isPlaying: true });
		}
	}

	handleMouseLeave() {
		this.setState({ isHovered: false, isPlaying: false });
	}

	handleFocusIn() {
		this.setState({ isFocused: true });
	}

	handleFocusOut(event) {
		if (!this.element.contains(event.relatedTarget)) {
			this.setState({ isFocused: false });
		}
	}

	handleNativePlay() {
		if (!this.state.isPlaying) {
			this.setState({ isPlaying: true });
		}
	}

	handleNativePause() {
		if (this.state.isPlaying) {
			this.setState({ isPlaying: false });
		}
	}

	handleSwupOut() {
		if (this.state.isPlaying) {
			this.setState({ isPlaying: false });
		}
	}

	togglePlay(event) {
		if (event) {
			event.preventDefault();
			event.stopPropagation();
		}
		this.hasInteracted = true;
		this.setState({
			isPlaying: !this.state.isPlaying,
			isManuallyPaused: this.state.isPlaying,
		});
	}

	stateChange(stateChanges) {
		if ("isPlaying" in stateChanges) {
			this._updateVideoState();
			this._updatePlayPauseButton();
		}
	}

	_updateVideoState() {
		const { video } = this.ref;

		if (this.state.isPlaying) {
			if (video.paused) {
				const playPromise = video.play();
				if (playPromise !== undefined) {
					playPromise.catch((error) => {
						// An AbortError only means that it was paused again before it had started
						if (error.name !== "AbortError") console.warn("VideoHolder autoplay blocked:", error);
						// Unless a later attempt is already under way
						if (video.paused) this.setState({ isPlaying: false });
					});
				}
			}
		} else {
			if (!video.paused) {
				video.pause();
			}
		}
	}

	_updatePlayPauseButton() {
		if (!this.ref.playPauseButton) return;

		const isPlaying = this.state.isPlaying;
		const playPauseBtn = this.ref.playPauseButton;

		playPauseBtn.setAttribute("aria-pressed", isPlaying.toString());
		playPauseBtn.setAttribute("title", isPlaying ? "Pause video" : "Play video");

		if (isPlaying) {
			playPauseBtn.classList.remove("is-paused");
			playPauseBtn.classList.add("is-playing");
		} else {
			playPauseBtn.classList.remove("is-playing");
			playPauseBtn.classList.add("is-paused");
		}

		if (!this.ref.playIconShape) {
			playPauseBtn.replaceChildren();
			playPauseBtn.insertAdjacentHTML(
				"beforeend",
				'<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="none" fill="currentColor"><path class="icon-shape"></path></svg>',
			);
			this.ref.playIconShape = playPauseBtn.querySelector(".icon-shape");
		}

		if (this.ref.playIconShape) {
			if (isPlaying) {
				this.ref.playIconShape.setAttribute("d", "M 6 4 L 10 4 L 10 20 L 6 20 Z M 14 4 L 18 4 L 18 20 L 14 20 Z");
			} else {
				this.ref.playIconShape.setAttribute("d", "M 5 3 L 12 7.5 L 12 16.5 L 5 21 Z M 12 7.5 L 19 12 L 19 12 L 12 16.5 Z");
			}
		}
	}
}

gia.register(VideoHolder);

/*
========================================
EXPECTED HTML
========================================

<div data-component="VideoHolder">
  <video data-ref="video" src="video.mp4" loop muted playsinline preload="metadata"></video>
  <button type="button" data-ref="playPauseButton" aria-label="Play or pause video" title="Play video" aria-pressed="false" class="play-pause-btn is-paused">
    <!-- Icons injected via JS -->
  </button>
</div>

With prefers-reduced-motion the video doesn't start by itself, only with the button.

========================================
SUGGESTED SCSS
========================================

div[data-component="VideoHolder"] {
  position: relative;
  overflow: hidden;

  video {
    width: 100%;
    height: auto;
    display: block;
  }

  button[data-ref="playPauseButton"] {
    position: absolute;
    bottom: 16px;
    right: 16px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
    border-radius: 50%;
    width: 48px;
    height: 48px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    pointer-events: none;
    transform: scale(0.8) translateZ(0);
    // A list instead of "all", and no will-change for the backdrop: it is blurred again for every video frame
    transition: 0.4s cubic-bezier(0.25, 1, 0.5, 1);
    transition-property: opacity, transform, background-color, border-color, box-shadow;

    svg path.icon-shape {
      transition: d 0.4s cubic-bezier(0.25, 1, 0.5, 1);
    }
  }

  &:hover button[data-ref="playPauseButton"],
  &:focus-within button[data-ref="playPauseButton"] {
    opacity: 1;
    pointer-events: auto;
    transform: scale(1) translateZ(0);
  }

  // The video doesn't start by itself, so show how to start it
  @media (prefers-reduced-motion: reduce) {
    button[data-ref="playPauseButton"].is-paused {
      opacity: 1;
      pointer-events: auto;
      transform: none;
    }
  }

  button[data-ref="playPauseButton"]:hover {
    background: rgba(255, 255, 255, 0.25);
    border-color: rgba(255, 255, 255, 0.4);
    transform: scale(1.1) translateZ(0);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
  }

  button[data-ref="playPauseButton"]:active {
    transform: scale(0.95) translateZ(0);
    background: rgba(255, 255, 255, 0.3);
  }
}
*/
