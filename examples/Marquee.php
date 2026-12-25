<?php
/**
 * Marquee
 *
 * get_template_part('template-parts/marquee', null, [
 *     'items' => ['Norholm', 'Little Skerry', 'Tangen'],
 * ]);
 */

$items = $args['items'] ?? [];

$options = [];
?>

<div data-component="Marquee" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div class="marquee-track" data-ref="track">
		<?php foreach ($items as $item) : ?>
			<div class="marquee-item"><?= wp_kses_post($item) ?></div>
		<?php endforeach ?>
	</div>
</div>
