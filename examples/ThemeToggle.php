<?php
/**
 * Switch between the light and the dark theme. A page can have several of them.
 *
 * Without a choice of the visitor the theme follows the system. To set it before the first paint, put this
 * into the <head>:
 * <script>
 *     document.documentElement.dataset.theme = localStorage.getItem('site-theme')
 *         || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
 * </script>
 *
 * get_template_part('template-parts/theme-toggle');
 */

$options = [];
?>

<button type="button" data-component="ThemeToggle" data-options="<?= esc_attr(wp_json_encode($options)) ?>" aria-label="<?= esc_attr__('Toggle dark mode', 'anweb') ?>">
	<svg class="icon-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
	<svg class="icon-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>
</button>
