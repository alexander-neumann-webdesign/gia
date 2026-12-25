<?php
/**
 * Button with a tooltip. The two attributes work on every element that can have the focus.
 *
 * get_template_part('template-parts/tooltip-button', null, [
 *     'text'    => 'Print',
 *     'tooltip' => 'Opens the timetable as a PDF',
 * ]);
 */

$text    = $args['text'] ?? '';
$tooltip = $args['tooltip'] ?? '';

$position = 'top';
?>

<button type="button" class="btn" data-component="Tooltip" data-tooltip="<?= esc_attr($tooltip) ?>" data-position="<?= esc_attr($position) ?>">
	<?= esc_html($text) ?>
</button>
