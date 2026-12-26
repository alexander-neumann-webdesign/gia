<?php
/**
 * Header that hides while scrolling down and comes back while scrolling up
 *
 * get_template_part('template-parts/header-bar');
 */

$options = [
	'scrollEvents' => true,
];
?>

<header data-component="Header" id="main-header" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div class="header-inner">
		<a class="logo" href="<?= esc_url(home_url('/')) ?>"><?= esc_html(get_bloginfo('name')) ?></a>
		<?php wp_nav_menu([
			'theme_location' => 'primary',
			'container'      => 'nav',
			'fallback_cb'    => false,
		]) ?>
	</div>
</header>
