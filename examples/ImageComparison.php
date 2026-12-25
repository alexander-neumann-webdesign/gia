<?php
/**
 * Comparison of two images of the same size
 *
 * get_template_part('template-parts/image-comparison', null, [
 *     'before' => 13, // IDs of the attachments
 *     'after'  => 14,
 * ]);
 */

$before = $args['before'] ?? 0;
$after  = $args['after'] ?? 0;

$start = 50;
?>

<div class="image-comparison" data-component="ImageComparison">
	<div class="image-comparison__before"><?= wp_get_attachment_image($before, 'large') ?></div>
	<div class="image-comparison__after"><?= wp_get_attachment_image($after, 'large') ?></div>
	<input type="range" class="image-comparison__slider" data-ref="slider" min="0" max="100" step="any" value="<?= esc_attr($start) ?>" aria-label="<?= esc_attr__('Move to compare the images', 'anweb') ?>">
	<div class="image-comparison__handle" aria-hidden="true">
		<div class="image-comparison__handle-button">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"/></svg>
		</div>
	</div>
</div>
