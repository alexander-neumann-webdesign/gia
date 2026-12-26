<?php
/**
 * Section with shapes that fall down behind the content
 *
 * get_template_part('template-parts/physics-section', null, [
 *     'title' => 'Playful by nature',
 *     'text'  => 'Click to drop more shapes.',
 * ]);
 */

$title = $args['title'] ?? '';
$text  = $args['text'] ?? '';

$options = [
	'colors' => ['#3355ff', '#8ea2ff', '#ff6f7d', '#ffb93d', '#22c08b'],
];
?>

<section class="physics-section" data-component="MatterPhysicsBackground" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<canvas class="physics-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="physics-content">
		<h2><?= esc_html($title) ?></h2>
		<p><?= esc_html($text) ?></p>
		<!-- WCAG 2.2.2: everything that moves for longer than five seconds can be stopped -->
		<button type="button" class="btn" data-ref="pauseToggle"><?= esc_html__('Pause', 'anweb') ?></button>
	</div>
</section>
