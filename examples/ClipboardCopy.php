<?php
/**
 * Button that copies a text, e.g. a voucher code
 *
 * get_template_part('template-parts/clipboard-copy', null, ['text' => 'SAVE20']);
 */

$text = $args['text'] ?? '';

$options = [];
?>

<button type="button" data-component="ClipboardCopy" data-copy-text="<?= esc_attr($text) ?>" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<span class="stack-children">
		<span class="sizer" aria-hidden="true"><?= esc_html($text) ?></span>
		<span class="sizer" aria-hidden="true"><?= esc_html($options['successText'] ?? 'Copied!') ?></span>
		<span data-ref="buttonText"><?= esc_html($text) ?></span>
	</span>
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<rect x="9" y="9" width="13" height="13" rx="2" class="copy-icon"/>
		<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" class="copy-icon"/>
		<path d="M20 6L9 17l-5-5" class="check-icon"/>
	</svg>
</button>
