<?php
/**
 * Slider for images
 *
 * get_template_part('template-parts/slider', null, [
 *     'images' => [13, 14, 15], // IDs of the attachments
 * ]);
 */

$images = $args['images'] ?? [];

$options = [];
?>

<div class="slider-wrapper" data-component="Slider" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div class="embla" data-ref="viewport">
		<div class="embla__container" data-ref="container">
			<?php foreach ($images as $image) : ?>
				<div class="embla__slide" data-ref="slide">
					<figure><?= wp_get_attachment_image($image, 'large') ?></figure>
				</div>
			<?php endforeach ?>
		</div>
	</div>
	<div class="slider-controls">
		<button type="button" class="slider-btn" data-ref="prevBtn" aria-label="<?= esc_attr__('Previous slide', 'anweb') ?>">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
		</button>
		<div class="embla__dots" data-ref="dotsContainer"></div>
		<button type="button" class="slider-btn" data-ref="nextBtn" aria-label="<?= esc_attr__('Next slide', 'anweb') ?>">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
		</button>
	</div>
</div>
