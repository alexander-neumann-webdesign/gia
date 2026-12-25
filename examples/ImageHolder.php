<?php
/**
 * Image with a parallax effect, which fades in once it has loaded
 *
 * get_template_part('template-parts/image-holder', null, [
 *     'image' => 13, // ID of the attachment
 *     'ratio' => '16 / 9',
 * ]);
 */

$image = $args['image'] ?? 0;
$ratio = $args['ratio'] ?? '3 / 2';

$options = [];
?>

<div data-component="ImageHolder" data-options="<?= esc_attr(wp_json_encode($options)) ?>" style="aspect-ratio: <?= esc_attr($ratio) ?>">
	<?= wp_get_attachment_image($image, 'full', false, ['data-ref' => 'img', 'loading' => 'lazy']) ?>
</div>
