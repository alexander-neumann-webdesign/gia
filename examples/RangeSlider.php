<?php
/**
 * Range slider with an input for every handle. The inputs are what a form sends.
 *
 * get_template_part('template-parts/range-slider', null, ['name' => 'price']);
 */

$name = $args['name'] ?? 'range';

$options = [
	'start' => [20, 80],
];
?>

<div data-component="RangeSlider" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div data-ref="slider"></div>
	<div class="range-inputs">
		<label><?= esc_html__('From', 'anweb') ?> <input type="number" data-ref="inputs" name="<?= esc_attr($name) ?>_min"></label>
		<label><?= esc_html__('To', 'anweb') ?> <input type="number" data-ref="inputs" name="<?= esc_attr($name) ?>_max"></label>
	</div>
</div>
