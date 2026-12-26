<?php
/**
 * Heading whose words appear one after the other. Tags such as <strong> are kept.
 *
 * get_template_part('template-parts/split-heading', null, [
 *     'text' => 'Good design is <em>quiet</em>',
 * ]);
 */

$text = $args['text'] ?? '';

$options = [];
?>

<h2 data-component="SplitText" data-options="<?= esc_attr(wp_json_encode($options)) ?>"><?= wp_kses_post($text) ?></h2>
