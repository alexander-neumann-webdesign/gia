export default {
	name: "VideoPlayer",
	description: "A video with controls of its own: timeline, volume and subtitles. It pauses as soon as it can't be seen any more.",
	icon: `<rect x="14" y="8" width="68" height="48" rx="3"/><path class="af" d="m41 18 17 10-17 10z"/><path d="M22 47h34"/><path class="a" d="M22 47h14"/><circle class="af" cx="36" cy="47" r="3"/><path d="M64 43v8M70 43v8"/>`,
	layout: "wide",
	height: 480,
	options: {
		autoplay: { default: true, description: "Starts by itself once it can be seen. Not for visitors who prefer less motion." },
		playOnHover: { default: false, description: "Runs only while the mouse is on it." },
		playOnClick: { default: false, description: "Shows a large button and waits for a click on it." },
	},
	styles: {
		"--video-control": { default: 48, min: 32, max: 72, step: 2, unit: "px", description: "Size of the buttons and of the timeline." },
		"--video-edge": { default: 16, min: 0, max: 48, step: 2, unit: "px", description: "Their distance from the edge." },
	},
	presets: [
		{ name: "Autoplay", options: {} },
		{ name: "On click", options: { playOnClick: true, autoplay: false } },
		{ name: "On hover", options: { playOnHover: true } },
	],
	html: `<div data-component="VideoPlayer" {{options}} tabindex="0" role="region" aria-label="Video player">
	<video data-ref="video" src="../assets/video/sample-video.mp4" loop muted playsinline preload="metadata">
		<track kind="subtitles" srclang="en" label="English" src="../assets/video/sample-subtitles.vtt">
	</video>
	<!-- Only for playOnClick -->
	<button type="button" class="big-play-button" data-ref="bigPlayButton" aria-label="Start the video">
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>
	</button>
	<div class="timeline-container">
		<input type="range" class="timeline-slider" data-ref="timelineSlider" min="0" max="0" step="0.01" value="0" aria-label="Position in the video">
	</div>
	<!-- The component adds the icons -->
	<div class="video-controls">
		<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="Play or pause the video" aria-pressed="false"></button>
		<button type="button" class="is-disabled" data-ref="subtitleButton" aria-label="Show subtitles" aria-pressed="false"></button>
		<div class="mute-container">
			<div class="volume-slider-wrapper">
				<input type="range" class="volume-slider" data-ref="volumeSlider" min="0" max="1" step="0.01" aria-label="Volume">
			</div>
			<button type="button" class="is-muted" data-ref="muteButton" aria-label="Turn the sound on or off" aria-pressed="true"></button>
		</div>
	</div>
</div>`,
};
