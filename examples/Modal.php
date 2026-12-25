<?php
/**
 * Modal with the button that opens it. More buttons with the same data-modal-target can be anywhere.
 *
 * get_template_part('template-parts/modal', null, [
 *     'id'      => 'delete-project',
 *     'button'  => 'Delete project',
 *     'title'   => 'Delete this project?',
 *     'content' => '<p>…</p>',
 * ]);
 */

$id      = $args['id'] ?? wp_unique_id('modal-');
$button  = $args['button'] ?? __('Open', 'anweb');
$title   = $args['title'] ?? '';
$content = $args['content'] ?? '';

$options = [];
?>

<button type="button" class="btn" data-modal-target="<?= esc_attr($id) ?>" aria-expanded="false" aria-controls="<?= esc_attr($id) ?>"><?= esc_html($button) ?></button>

<dialog data-component="Modal" id="<?= esc_attr($id) ?>" data-options="<?= esc_attr(wp_json_encode($options)) ?>" aria-labelledby="<?= esc_attr("$id-title") ?>">
	<button type="button" class="modal-close" data-ref="closeButton" aria-label="<?= esc_attr__('Close', 'anweb') ?>">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
	</button>
	<h2 id="<?= esc_attr("$id-title") ?>"><?= esc_html($title) ?></h2>
	<?= wp_kses_post($content) ?>
</dialog>
