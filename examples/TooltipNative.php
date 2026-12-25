<?php
/**
 * Buttons that share one tooltip, which moves from button to button
 *
 * get_template_part('template-parts/tooltip-group', null, [
 *     'items' => [
 *         ['text' => 'Profile', 'tooltip' => 'Name, address and photo'],
 *     ],
 * ]);
 *
 * Without data-tooltip-group every button has a tooltip of its own.
 */

$items = $args['items'] ?? [];
$group = wp_unique_id('tooltips-');

$position = 'top';
?>

<?php foreach ($items as $item) : ?>
	<button type="button" class="btn" data-component="TooltipNative" data-tooltip="<?= esc_attr($item['tooltip']) ?>" data-tooltip-group="<?= esc_attr($group) ?>" data-position="<?= esc_attr($position) ?>">
		<?= esc_html($item['text']) ?>
	</button>
<?php endforeach ?>
