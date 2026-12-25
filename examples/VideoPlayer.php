<?php
/**
 * Video player with a timeline, volume and subtitles
 *
 * get_template_part('template-parts/video-player', null, [
 *     'video'     => 21, // IDs of the attachments
 *     'poster'    => 22,
 *     'subtitles' => 23,
 * ]);
 */

$video     = $args['video'] ?? 0;
$poster    = $args['poster'] ?? 0;
$subtitles = $args['subtitles'] ?? 0;

$options = [];
?>

<div data-component="VideoPlayer" data-options="<?= esc_attr(wp_json_encode($options)) ?>" tabindex="0" role="region" aria-label="<?= esc_attr__('Video player', 'anweb') ?>">
	<video data-ref="video" src="<?= esc_url(wp_get_attachment_url($video)) ?>" <?php if ($poster) : ?>poster="<?= esc_url(wp_get_attachment_image_url($poster, 'large')) ?>"<?php endif ?> loop muted playsinline preload="metadata">
		<?php if ($subtitles) : ?>
			<track kind="subtitles" srclang="<?= esc_attr(substr(get_locale(), 0, 2)) ?>" label="<?= esc_attr__('Subtitles', 'anweb') ?>" src="<?= esc_url(wp_get_attachment_url($subtitles)) ?>">
		<?php endif ?>
	</video>
	<button type="button" class="big-play-button" data-ref="bigPlayButton" aria-label="<?= esc_attr__('Start the video', 'anweb') ?>">
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>
	</button>
	<div class="timeline-container">
		<input type="range" class="timeline-slider" data-ref="timelineSlider" min="0" max="0" step="0.01" value="0" aria-label="<?= esc_attr__('Position in the video', 'anweb') ?>">
	</div>
	<div class="video-controls">
		<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="<?= esc_attr__('Play or pause the video', 'anweb') ?>" aria-pressed="false"></button>
		<button type="button" class="is-disabled" data-ref="subtitleButton" aria-label="<?= esc_attr__('Show subtitles', 'anweb') ?>" aria-pressed="false"></button>
		<div class="mute-container">
			<div class="volume-slider-wrapper">
				<input type="range" class="volume-slider" data-ref="volumeSlider" min="0" max="1" step="0.01" aria-label="<?= esc_attr__('Volume', 'anweb') ?>">
			</div>
			<button type="button" class="is-muted" data-ref="muteButton" aria-label="<?= esc_attr__('Turn the sound on or off', 'anweb') ?>" aria-pressed="true"></button>
		</div>
	</div>
</div>
