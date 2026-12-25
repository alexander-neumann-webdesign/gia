<?php
/**
 * Bottom sheet with the button that opens it
 *
 * get_template_part('template-parts/bottom-sheet', null, [
 *     'id'      => 'departures',
 *     'button'  => 'Show departures',
 *     'title'   => 'Departures today',
 *     'content' => '<p>…</p>',
 * ]);
 *
 * For scaleBackground, wrap the rest of the page in <div data-bottom-sheet-wrapper> and leave the
 * sheet itself outside.
 */

$id      = $args['id'] ?? wp_unique_id('sheet-');
$button  = $args['button'] ?? __('Open', 'anweb');
$title   = $args['title'] ?? '';
$content = $args['content'] ?? '';

$options = [
	'scaleBackground' => true,
];
?>

<button type="button" class="btn" data-bottom-sheet-target="<?= esc_attr($id) ?>" aria-expanded="false" aria-controls="<?= esc_attr($id) ?>"><?= esc_html($button) ?></button>

<div class="bottom-sheet" data-component="BottomSheet" id="<?= esc_attr($id) ?>" data-options="<?= esc_attr(wp_json_encode($options)) ?>" role="dialog" aria-modal="true" aria-labelledby="<?= esc_attr("$id-title") ?>">
	<div data-ref="overlay" aria-hidden="true"></div>
	<div data-ref="drawer" tabindex="-1">
		<div data-ref="handle" aria-hidden="true"></div>
		<div data-ref="scrollable">
			<h2 id="<?= esc_attr("$id-title") ?>"><?= esc_html($title) ?></h2>
			<?= wp_kses_post($content) ?>
			<button type="button" class="btn" data-ref="closeBtn"><?= esc_html__('Close', 'anweb') ?></button>
		</div>
	</div>
</div>
