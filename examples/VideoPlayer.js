class VideoPlayer extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			playOnHover: false,
			playOnClick: false,
			autoplay: true,
		};

		this.ref = {
			video: null,
			playPauseButton: null,
			subtitleButton: null,
			muteButton: null,
			volumeSlider: null,
			timelineSlider: null,
			bigPlayButton: null,
		};

		this.setState({
			isPlaying: false,
			isManuallyPaused: false,
			isInViewport: false,
			isMuted: true,
			volume: 1,
			subtitlesEnabled: false,
			duration: 0,
			isHovered: false,
			isFocused: false,
			hasStarted: !this.options.playOnClick,
			hasInteracted: false,
		});

		this._previousVolume = 1;
		this._renderLoopTick = this._renderLoopTick.bind(this);
	}

	mount() {
		if (!this.ref.video) {
			console.warn("VideoPlayer: Missing element with data-ref='video'.");
			return;
		}

		// A11y: Ensure component is focusable and has a role
		if (!this.element.hasAttribute("tabindex")) {
			this.element.setAttribute("tabindex", "0");
		}
		if (!this.element.hasAttribute("role")) {
			this.element.setAttribute("role", "region");
			this.element.setAttribute("aria-label", "Video player");
		}

		this.listen("keydown", this.handleKeyDown);

		this.listen(this.ref.video, "play", this.handleNativePlay);
		this.listen(this.ref.video, "pause", this.handleNativePause);
		this.setState({ isPlaying: !this.ref.video.paused });

		// Calls handleReducedMotion() right away, and again when the setting changes
		this.observeMediaQuery("(prefers-reduced-motion: reduce)", this.handleReducedMotion);

		// Setup Intersection Observer to play/pause video when entering/leaving viewport
		this.observeIntersection(this.element, this.handleIntersect, {
			rootMargin: "0px",
			threshold: 0.01, // Start playing as soon as 1% is visible
		});

		if (this.ref.playPauseButton) {
			this.listen(this.ref.playPauseButton, "click", this.togglePlay);
		}

		this.listen(this.ref.bigPlayButton, "click", this.handleBigPlayClick);

		if (this.ref.subtitleButton) {
			this.listen(this.ref.subtitleButton, "click", this.toggleSubtitles);

			// Initialize state from DOM (check if any track is showing)
			let hasSubtitlesShowing = false;
			const tracks = this.ref.video.textTracks;
			for (let i = 0; i < tracks.length; i++) {
				if (tracks[i].mode === "showing") {
					hasSubtitlesShowing = true;
					break;
				}
			}
			this.setState({ subtitlesEnabled: hasSubtitlesShowing });
		}

		if (this.ref.muteButton) {
			this.listen(this.ref.muteButton, "click", this.toggleMute);
			this.listen(this.ref.video, "volumechange", this.handleVolumeChange);

			// Initialize state from DOM
			this.setState({
				isMuted: this.ref.video.muted,
				volume: this.ref.video.muted ? 0 : this.ref.video.volume,
			});
		}

		if (this.ref.volumeSlider) {
			this.listen(this.ref.volumeSlider, "input", this.handleVolumeInput);
			const initialVolume = this.ref.video.muted ? 0 : this.ref.video.volume;
			this.ref.volumeSlider.value = initialVolume;
			this.ref.volumeSlider.style.setProperty("--volume-progress", initialVolume);
		}

		if (this.ref.timelineSlider) {
			this.listen(this.ref.timelineSlider, "input", this.handleTimelineInput);
			this.listen(this.ref.timelineSlider, "pointerdown", this.handleTimelineDragStart);
			// Not the change event of the slider: there is none if it is released where it was pressed
			this.listen(window, "pointerup", this.handleTimelineDragEnd);
			this.listen(window, "pointercancel", this.handleTimelineDragEnd);
			this.listen(this.ref.video, "timeupdate", this.handleTimeUpdate);
			this.listen(this.ref.video, "loadedmetadata", this.handleLoadedMetadata);

			if (this.ref.video.readyState >= 1) {
				this.setState({ duration: this.ref.video.duration });
			}
		}

		this.listen("mouseenter", this.handleMouseEnter);
		this.listen("mouseleave", this.handleMouseLeave);
		this.listen("focusin", this.handleFocusIn);
		this.listen("focusout", this.handleFocusOut);

		// Swup integration: Stop video playback on page transition
		if (window.swup) {
			window.swup.hooks.on("animation:out:start", this.handleSwupOut);
		}
	}

	unmount() {
		if (window.swup && this.handleSwupOut) {
			window.swup.hooks.off("animation:out:start", this.handleSwupOut);
		}

		this._stopRenderLoop();
	}

	handleReducedMotion(prefersReducedMotion) {
		this.prefersReducedMotion = prefersReducedMotion;

		if (prefersReducedMotion) {
			this.ref.video.autoplay = false;
			if (!this.state.hasInteracted) this.setState({ isPlaying: false });
		} else if (this.options.autoplay && !this.options.playOnHover) {
			// Load the video one screen early, so it can start as soon as it scrolls into view
			this.observeIntersection(this.element, this.handleNear, { rootMargin: "100% 0px 100% 0px", once: true });
			if (this.state.isInViewport && this.canAutoplay()) this.setState({ isPlaying: true });
		}
	}

	/** Whether scrolling to the video or hovering it may start it. With prefers-reduced-motion only a click can. */
	canAutoplay() {
		const { isManuallyPaused, hasInteracted } = this.state;
		return !isManuallyPaused && (hasInteracted || (this.options.autoplay && !this.prefersReducedMotion));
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
		// Leave shortcuts like Ctrl+C to the browser
		if (event.ctrlKey || event.metaKey || event.altKey) return;

		// Spacebar for play/pause
		if (event.key === " " || event.code === "Space") {
			// A focused button (e.g. mute) is pressed instead
			if (event.target.closest("button, a")) return;
			// Prevent default page scroll on spacebar
			event.preventDefault();
			if (event.repeat) return;
			if (!this.state.hasStarted) {
				this.handleBigPlayClick();
			} else {
				this.togglePlay();
			}
		}
		if (event.repeat) return;
		// 'm' or 'M' for mute/unmute
		if (event.key === "m" || event.key === "M") {
			if (this.state.hasStarted) this.toggleMute();
		}
		// 'c' or 'C' for captions/subtitles
		if (event.key === "c" || event.key === "C") {
			if (this.state.hasStarted) this.toggleSubtitles();
		}
	}

	handleMouseEnter() {
		this.setState({ isHovered: true });
		if (this.options.playOnHover && this.canAutoplay()) {
			this.setState({ isPlaying: true });
		}
	}

	handleMouseLeave() {
		this.setState({ isHovered: false });
		if (this.options.playOnHover) {
			this.setState({ isPlaying: false });
		}
	}

	handleFocusIn() {
		this.setState({ isFocused: true });
	}

	handleFocusOut(event) {
		// Only set to false if focus completely left the element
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

	handleVolumeChange() {
		if (this.state.isMuted !== this.ref.video.muted) {
			this.setState({ isMuted: this.ref.video.muted });
		}
		if (this.state.volume !== this.ref.video.volume) {
			this.setState({ volume: this.ref.video.volume });
		}
	}

	handleVolumeInput(event) {
		const newVolume = event.target.valueAsNumber;
		if (newVolume > 0) {
			this._previousVolume = newVolume;
		}
		this.setState({
			volume: newVolume,
			isMuted: newVolume === 0,
		});
	}

	handleTimelineInput(event) {
		const newTime = event.target.valueAsNumber;
		this.ref.video.currentTime = newTime;
		this._syncTimelineDOM(newTime);
	}

	handleTimelineDragStart() {
		this._isScrubbing = true;
	}

	handleTimelineDragEnd() {
		this._isScrubbing = false;
	}

	handleTimeUpdate() {
		// While scrubbing the timeline follows the pointer, not the video that is still catching up
		if (this._isScrubbing) return;

		// Conserve CPU by halting timeline updates when invisible
		const isVisible = this.state.isHovered || this.state.isFocused;
		if (isVisible) {
			this._syncTimelineDOM(this.ref.video.currentTime);
		}
	}

	_renderLoopTick() {
		const isVisible = this.state.isHovered || this.state.isFocused;
		if (!this.state.isPlaying || !isVisible) {
			this._rAF = null;
			return; // Organically halt loop if state changed
		}

		if (!this._isScrubbing) {
			this._syncTimelineDOM(this.ref.video.currentTime);
		}

		this._rAF = requestAnimationFrame(this._renderLoopTick);
	}

	_startRenderLoop() {
		if (this._rAF || !this.ref.timelineSlider) return;
		this._rAF = requestAnimationFrame(this._renderLoopTick);
	}

	_stopRenderLoop() {
		if (this._rAF) {
			cancelAnimationFrame(this._rAF);
			this._rAF = null;
		}
	}

	handleLoadedMetadata() {
		this.setState({ duration: this.ref.video.duration });
	}

	handleSwupOut() {
		if (this.state.isPlaying) {
			this.setState({ isPlaying: false });
		}
	}

	handleBigPlayClick(event) {
		if (event) {
			event.preventDefault();
			event.stopPropagation();
		}

		if (this.ref.video) {
			this.ref.video.currentTime = 0;
		}

		this.setState({
			hasStarted: true,
			hasInteracted: true,
			isPlaying: true,
			isManuallyPaused: false,
			isMuted: false,
			volume: this._previousVolume > 0 ? this._previousVolume : 1,
		});
	}

	togglePlay(event) {
		if (event) {
			event.preventDefault();
			event.stopPropagation();
		}

		this.setState({
			hasInteracted: true,
			isPlaying: !this.state.isPlaying,
			isManuallyPaused: this.state.isPlaying, // If it was playing and we toggle, it means manual pause. If it was paused and we toggle, it's manual play (not manually paused).
		});
	}

	toggleMute(event) {
		if (event) {
			event.preventDefault();
			event.stopPropagation();
		}

		const willBeMuted = !this.state.isMuted;

		if (willBeMuted && this.state.volume > 0) {
			this._previousVolume = this.state.volume;
		}

		this.setState({
			isMuted: willBeMuted,
			volume: willBeMuted ? 0 : this._previousVolume > 0 ? this._previousVolume : 1,
		});
	}

	toggleSubtitles(event) {
		if (event) {
			event.preventDefault();
			event.stopPropagation();
		}

		this.setState({
			subtitlesEnabled: !this.state.subtitlesEnabled,
		});
	}

	stateChange(stateChanges) {
		if ("isPlaying" in stateChanges || "isHovered" in stateChanges || "isFocused" in stateChanges) {
			if ("isPlaying" in stateChanges) {
				this._updateVideoState();
				this._updatePlayPauseButton();
			}

			const isVisible = this.state.isHovered || this.state.isFocused;
			if (this.state.isPlaying && isVisible) {
				this._startRenderLoop();
			} else {
				this._stopRenderLoop();
			}
		}

		if ("isMuted" in stateChanges || "volume" in stateChanges) {
			this._updateMuteState();
			this._updateMuteButton();
		}

		if ("subtitlesEnabled" in stateChanges) {
			this._updateSubtitlesState();
			this._updateSubtitleButton();
		}

		if ("duration" in stateChanges) {
			this._syncTimelineDOM(this.ref.video.currentTime);
		}

		if ("hasStarted" in stateChanges) {
			if (this.ref.bigPlayButton) {
				this.ref.bigPlayButton.setAttribute("aria-hidden", this.state.hasStarted.toString());
			}
		}

		if (("isHovered" in stateChanges || "isFocused" in stateChanges) && (this.state.isHovered || this.state.isFocused)) {
			this.handleTimeUpdate();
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
						if (error.name !== "AbortError") console.warn("Video autoplay blocked:", error);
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

	_syncTimelineDOM(currentTime) {
		if (!this.ref.timelineSlider) return;

		const duration = this.state.duration;
		const progress = duration > 0 ? currentTime / duration : 0;

		if (this._lastDuration !== duration) {
			this.ref.timelineSlider.max = duration;
			this._lastDuration = duration;
		} else if (Math.abs(progress - this._lastTimelineProgress) < 1 / 4000) {
			// Less than half a pixel, even on a wide timeline. In a video of ten minutes that are most of the frames.
			return;
		}
		this._lastTimelineProgress = progress;

		// Only update native value if the user isn't currently dragging it
		// The _isScrubbing flag prevents the slider jumping while dragging
		if (!this._isScrubbing) this.ref.timelineSlider.value = currentTime;
		this.ref.timelineSlider.style.setProperty("--timeline-progress", progress);
	}

	_updateMuteState() {
		if (this.ref.video.muted !== this.state.isMuted) {
			this.ref.video.muted = this.state.isMuted;
		}
		if (this.ref.video.volume !== this.state.volume) {
			this.ref.video.volume = this.state.volume;
		}
	}

	_updateSubtitlesState() {
		const tracks = this.ref.video.textTracks;
		if (!tracks) return;

		for (let i = 0; i < tracks.length; i++) {
			tracks[i].mode = this.state.subtitlesEnabled ? "showing" : "hidden";
		}
	}

	_updateSubtitleButton() {
		if (!this.ref.subtitleButton) return;

		const isEnabled = this.state.subtitlesEnabled;
		const subtitleBtn = this.ref.subtitleButton;

		subtitleBtn.setAttribute("aria-pressed", isEnabled.toString());
		subtitleBtn.setAttribute("title", isEnabled ? "Disable subtitles" : "Enable subtitles");

		if (isEnabled) {
			subtitleBtn.classList.remove("is-disabled");
			subtitleBtn.classList.add("is-enabled");
		} else {
			subtitleBtn.classList.remove("is-enabled");
			subtitleBtn.classList.add("is-disabled");
		}

		if (!this.ref.subtitleIconShape) {
			subtitleBtn.replaceChildren();
			subtitleBtn.insertAdjacentHTML(
				"beforeend",
				'<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="icon-shape"></path></svg>',
			);
			this.ref.subtitleIconShape = subtitleBtn.querySelector(".icon-shape");
		}

		if (this.ref.subtitleIconShape) {
			if (isEnabled) {
				this.ref.subtitleIconShape.setAttribute(
					"d",
					"M 3 6 L 21 6 L 21 18 L 3 18 Z M 15 14 L 17 14 M 7 14 L 12 14 M 13 10 L 17 10 M 7 10 L 10 10 M 7 14 L 12 14",
				);
			} else {
				this.ref.subtitleIconShape.setAttribute(
					"d",
					"M 3 6 L 21 6 L 21 18 L 3 18 Z M 12 12 L 15 15 M 9 15 L 12 12 M 15 9 L 12 12 M 9 9 L 12 12 M 9 15 L 12 12",
				);
			}
		}
	}

	_updateMuteButton() {
		if (!this.ref.muteButton) return;

		const isMuted = this.state.isMuted;
		const muteBtn = this.ref.muteButton;

		muteBtn.setAttribute("aria-pressed", isMuted.toString());
		muteBtn.setAttribute("title", isMuted ? "Unmute video" : "Mute video");

		if (isMuted) {
			muteBtn.classList.remove("is-unmuted");
			muteBtn.classList.add("is-muted");
		} else {
			muteBtn.classList.remove("is-muted");
			muteBtn.classList.add("is-unmuted");
		}

		if (!this.ref.muteIconShape) {
			muteBtn.replaceChildren();
			muteBtn.insertAdjacentHTML(
				"beforeend",
				'<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="icon-shape"></path></svg>',
			);
			this.ref.muteIconShape = muteBtn.querySelector(".icon-shape");
		}

		if (this.ref.muteIconShape) {
			if (isMuted || this.state.volume === 0) {
				this.ref.muteIconShape.setAttribute(
					"d",
					"M 11 5 L 6 9 L 2 9 L 2 15 L 6 15 L 11 19 L 11 5 Z M 15 9 C 17 11, 19 13, 21 15 M 21 9 C 19 11, 17 13, 15 15",
				);
			} else if (this.state.volume < 0.5) {
				this.ref.muteIconShape.setAttribute(
					"d",
					"M 11 5 L 6 9 L 2 9 L 2 15 L 6 15 L 11 19 L 11 5 Z M 15 9 C 17 11, 17 13, 15 15 M 15 12 C 15 12, 15 12, 15 12",
				);
			} else {
				this.ref.muteIconShape.setAttribute(
					"d",
					"M 11 5 L 6 9 L 2 9 L 2 15 L 6 15 L 11 19 L 11 5 Z M 15 9 C 17 11, 17 13, 15 15 M 18 6 C 22 10, 22 14, 18 18",
				);
			}
		}

		if (this.ref.volumeSlider) {
			if (this._lastVolume !== this.state.volume) {
				this.ref.volumeSlider.value = this.state.volume;
				this.ref.volumeSlider.style.setProperty("--volume-progress", this.state.volume);
				this._lastVolume = this.state.volume;
			}
		}
	}
}

gia.register(VideoPlayer);
