<?php
/**
 * Magnetic button
 *
 * get_template_part('template-parts/magnetic-button', null, [
 *     'text' => 'Start a project',
 *     'url'  => get_permalink($page_id),
 * ]);
 */

$text = $args['text'] ?? '';
$url  = $args['url'] ?? '#';

$options = [
	'textStrength' => 0.25,
];
?>

<div class="magnetic-wrap" data-component="Magnetic" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<a class="btn" data-ref="element" href="<?= esc_url($url) ?>">
		<span data-ref="text"><?= esc_html($text) ?></span>
	</a>
</div>
