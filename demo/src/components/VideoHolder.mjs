export default {
	name: "VideoHolder",
	description: "A muted video in a loop, as a replacement for GIFs. It only runs while it can be seen.",
	icon: `<rect x="14" y="10" width="68" height="44" rx="3"/><path class="soft" d="M14 40c12-8 20 4 34-2s22-8 34 0v13a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z"/><path d="M14 40c12-8 20 4 34-2s22-8 34 0"/><circle class="af" cx="48" cy="29" r="10"/><path class="i" d="M45.500 25v8M50.500 25v8"/>`,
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
	<video data-ref="video" src="../assets/video/sample-video.mp4" loop muted playsinline preload="metadata"></video>
	<!-- The component adds the icon -->
	<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="Play or pause the video" aria-pressed="false"></button>
</div>`,
};
