<?php
/**
 * Off-canvas menu with the button that opens it
 *
 * Put it outside of <main>: the main content becomes inert while the menu is open.
 *
 * get_template_part('template-parts/off-canvas-menu', null, ['id' => 'main-menu']);
 */

$id = $args['id'] ?? 'main-menu';

$options = [];
?>

<button type="button" data-offcanvas-target="<?= esc_attr($id) ?>" aria-label="<?= esc_attr__('Open menu', 'anweb') ?>" aria-expanded="false" aria-controls="<?= esc_attr($id) ?>">
	<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
</button>

<div data-component="OffCanvasMenu" id="<?= esc_attr($id) ?>" data-options="<?= esc_attr(wp_json_encode($options)) ?>" role="dialog" aria-modal="true" aria-label="<?= esc_attr__('Main navigation', 'anweb') ?>" aria-hidden="true">
	<div class="offcanvas-content">
		<button type="button" data-ref="closeButtons" aria-label="<?= esc_attr__('Close menu', 'anweb') ?>">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
		</button>
		<?php wp_nav_menu([
			'theme_location' => 'off-canvas-menu',
			'container'      => 'nav',
			'fallback_cb'    => false,
		]) ?>
	</div>
</div>
