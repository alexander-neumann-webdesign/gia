<?php
/**
 * Muted video in a loop, instead of a GIF
 *
 * get_template_part('template-parts/video-holder', null, ['video' => 21]); // ID of the attachment
 */

$video = $args['video'] ?? 0;

$options = [];
?>

<div data-component="VideoHolder" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<video data-ref="video" src="<?= esc_url(wp_get_attachment_url($video)) ?>" loop muted playsinline preload="metadata"></video>
	<button type="button" class="is-paused" data-ref="playPauseButton" aria-label="<?= esc_attr__('Play or pause the video', 'anweb') ?>" aria-pressed="false"></button>
</div>
