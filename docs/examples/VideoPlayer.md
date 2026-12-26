<!-- Built by scripts/docs.mjs from demo/src/components/VideoPlayer.mjs and examples/VideoPlayer.php. Run `npm run build:docs` instead of editing it. -->

# VideoPlayer

A video with controls of its own: timeline, volume and subtitles. It pauses as soon as it can't be seen any more.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/VideoPlayer.html) · Files: [VideoPlayer.js](../../examples/VideoPlayer.js), [VideoPlayer.scss](../../examples/VideoPlayer.scss), [VideoPlayer.php](../../examples/VideoPlayer.php) · [How to use an example](readme.md#use-an-example)

- Doesn't autoplay if the visitor prefers reduced motion.

## Markup

```html
<div data-component="VideoPlayer" tabindex="0" role="region" aria-label="Video player">
	<video data-ref="video" src="video/loop.mp4" loop muted playsinline preload="metadata">
		<track kind="subtitles" srclang="en" label="English" src="video/sample-subtitles.vtt">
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
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `autoplay` | boolean | `true` | Starts by itself once it can be seen. Not for visitors who prefer less motion. |
| `playOnHover` | boolean | `false` | Runs only while the mouse is on it. |
| `playOnClick` | boolean | `false` | Shows a large button and waits for a click on it. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-autoplay`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--video-control` | `48px` | Size of the buttons and of the timeline. |
| `--video-edge` | `16px` | Their distance from the edge. |

## Variants

**On click**: `data-options='{"autoplay":false,"playOnClick":true}'`

**On hover**: `data-options='{"playOnHover":true}'`

## WordPress

From the head of `examples/VideoPlayer.php`:

```text
Video player with a timeline, volume and subtitles

get_template_part('template-parts/video-player', null, [
    'video'     => 21, // IDs of the attachments
    'poster'    => 22,
    'subtitles' => 23,
]);
```
