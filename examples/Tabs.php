<?php
/**
 * Tabs
 *
 * get_template_part('template-parts/tabs', null, [
 *     'label' => 'Your trip',
 *     'items' => [
 *         ['title' => 'Timetable', 'content' => '<p>Every hour from 6 am.</p>'],
 *     ],
 * ]);
 */

$items       = $args['items'] ?? [];
$label       = $args['label'] ?? '';
$prefix      = wp_unique_id('tabs-');
$orientation = 'horizontal';
?>

<div data-component="Tabs">
	<div data-ref="tabList" role="tablist" aria-orientation="<?= esc_attr($orientation) ?>" aria-label="<?= esc_attr($label) ?>">
		<?php foreach ($items as $i => $item) : ?>
			<button type="button" data-ref="tab" role="tab" id="<?= esc_attr("$prefix-tab-$i") ?>" aria-controls="<?= esc_attr("$prefix-panel-$i") ?>" aria-selected="<?= $i === 0 ? 'true' : 'false' ?>" <?= $i === 0 ? '' : 'tabindex="-1"' ?>>
				<?= esc_html($item['title']) ?>
			</button>
		<?php endforeach ?>
	</div>
	<div class="tab-panels">
		<?php foreach ($items as $i => $item) : ?>
			<div data-ref="panel" role="tabpanel" id="<?= esc_attr("$prefix-panel-$i") ?>" aria-labelledby="<?= esc_attr("$prefix-tab-$i") ?>" <?= $i === 0 ? '' : 'hidden' ?>>
				<?= wp_kses_post($item['content']) ?>
			</div>
		<?php endforeach ?>
	</div>
</div>
