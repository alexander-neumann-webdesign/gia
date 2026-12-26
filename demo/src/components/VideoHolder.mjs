export default {
	name: "VideoHolder",
	description: "A muted video in a loop, as a replacement for GIFs. It only runs while it can be seen.",
	keywords: "background video autoplay on hover",
	notes: [
		"If the visitor prefers reduced motion, only its button starts the video.",
	],
	layout: "wide",
	height: 480,
	options: {
		playOnHover: { default: false, description: "Runs only while the mouse is on it." },
	},
	styles: {
		"--video-button": { default: 48, min: 32, max: 96, step: 4, unit: "px", description: "Size of the button." },
	},
	presets: [
		{ name: "Always", options: {} },
		{ name: "On hover", options: { playOnHover: true } },
	],
	html: `<div data-component="VideoHolder" {{options}}>
	<video data-ref="video" src="../assets/video/loop.mp4" loop muted playsinline preload="metadata"></video>
	<!-- The component adds the icon -->
	<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="Play or pause the video" aria-pressed="false"></button>
</div>`,
};
