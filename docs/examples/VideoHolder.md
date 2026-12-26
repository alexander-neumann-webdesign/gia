<!-- Built by scripts/docs.mjs from demo/src/components/VideoHolder.mjs and examples/VideoHolder.php. Run `npm run build:docs` instead of editing it. -->

# VideoHolder

A muted video in a loop, as a replacement for GIFs. It only runs while it can be seen.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/VideoHolder.html) · Files: [VideoHolder.js](../../examples/VideoHolder.js), [VideoHolder.scss](../../examples/VideoHolder.scss), [VideoHolder.php](../../examples/VideoHolder.php) · [How to use an example](readme.md#use-an-example)

- If the visitor prefers reduced motion, only its button starts the video.

## Markup

```html
<div data-component="VideoHolder">
	<video data-ref="video" src="video/loop.mp4" loop muted playsinline preload="metadata"></video>
	<!-- The component adds the icon -->
	<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="Play or pause the video" aria-pressed="false"></button>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `playOnHover` | boolean | `false` | Runs only while the mouse is on it. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-play-on-hover`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--video-button` | `48px` | Size of the button. |

## Variants

**On hover**: `data-options='{"playOnHover":true}'`

## WordPress

From the head of `examples/VideoHolder.php`:

```text
Muted video in a loop, instead of a GIF

get_template_part('template-parts/video-holder', null, ['video' => 21]); // ID of the attachment
```
