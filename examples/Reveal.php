<?php
/**
 * Elements that appear one after the other when they scroll into view
 *
 * get_template_part('template-parts/reveal-cards', null, [
 *     'items' => [
 *         ['title' => 'Design', 'text' => 'Interfaces and systems'],
 *     ],
 * ]);
 *
 * So that nothing stays hidden without JavaScript, put this into the <head>:
 * <noscript><style>.reveal-item { opacity: 1 !important; transform: none !important; }</style></noscript>
 */

$items = $args['items'] ?? [];

$options = [];
?>

<div class="cards" data-component="Reveal" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<?php foreach ($items as $i => $item) : ?>
		<article class="reveal-item" style="--i: <?= (int) $i ?>">
			<h3><?= esc_html($item['title']) ?></h3>
			<p><?= esc_html($item['text']) ?></p>
		</article>
	<?php endforeach ?>
</div>
