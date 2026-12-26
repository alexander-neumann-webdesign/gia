<?php
/**
 * Columns that move at a different speed while the page scrolls
 *
 * get_template_part('template-parts/scroll-columns', null, [
 *     'images' => [13, 14, 15], // IDs of the attachments
 * ]);
 */

$images = $args['images'] ?? [];

$options = [
	'reducedMotionProgress' => 0.5,
];
?>

<div class="scroll-columns" data-component="ScrollEffect" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<?php foreach ($images as $image) : ?>
		<?= wp_get_attachment_image($image, 'medium_large') ?>
	<?php endforeach ?>
</div>
