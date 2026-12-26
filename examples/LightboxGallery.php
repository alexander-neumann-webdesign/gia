<?php
/**
 * Gallery that opens its images in a lightbox. Without JavaScript, the links open the image files.
 *
 * get_template_part('template-parts/lightbox-gallery', null, [
 *     'images' => [13, 14, 15], // IDs of the attachments
 * ]);
 */

$images = $args['images'] ?? [];

$options = [];
?>

<div data-component="LightboxGallery" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<?php foreach ($images as $image) : ?>
		<?php [$src, $width, $height] = wp_get_attachment_image_src($image, 'full') ?>
		<a href="<?= esc_url($src) ?>" data-lightbox data-no-swup data-cropped="true" data-pswp-width="<?= esc_attr($width) ?>" data-pswp-height="<?= esc_attr($height) ?>">
			<?= wp_get_attachment_image($image, 'medium_large', false, ['loading' => 'lazy']) ?>
		</a>
	<?php endforeach ?>
</div>
