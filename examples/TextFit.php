<?php
/**
 * Text that is always as wide as the element around it
 *
 * get_template_part('template-parts/text-fit', null, ['text' => 'Made to fit']);
 */

$text = $args['text'] ?? '';

$options = [
	'multiLine' => false,
];
?>

<div class="text-fit">
	<h2 data-component="TextFit" data-options="<?= esc_attr(wp_json_encode($options)) ?>"><?= esc_html($text) ?></h2>
</div>
