<?php
/**
 * Number that counts up. The component reads it, with everything in front and behind it, from the text.
 *
 * get_template_part('template-parts/count-up', null, [
 *     'text'  => '11,500+',
 *     'label' => 'requests per second',
 * ]);
 */

$text  = $args['text'] ?? '';
$label = $args['label'] ?? '';

$options = [];
?>

<p class="stat">
	<strong data-component="CountUp" data-options="<?= esc_attr(wp_json_encode($options)) ?>"><?= esc_html($text) ?></strong>
	<?= esc_html($label) ?>
</p>
