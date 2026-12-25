<?php
/**
 * Pong against the computer. The mouse or a finger moves the left paddle.
 *
 * get_template_part('template-parts/pong');
 */

$options = [];
?>

<section class="pong-section" data-component="PongGame" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<canvas class="pong-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="pong-content">
		<div class="pong-scoreboard">
			<div><span><?= esc_html__('You', 'anweb') ?></span> <span class="score" data-ref="playerScoreDisplay">0</span></div>
			<div><span><?= esc_html__('Computer', 'anweb') ?></span> <span class="score" data-ref="aiScoreDisplay">0</span></div>
		</div>
		<button type="button" class="pong-pause-btn" data-ref="pauseToggle" aria-label="<?= esc_attr__('Pause the game', 'anweb') ?>">
			<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path style="transition: d 0.3s ease" d="M 6 5 L 10 5 L 10 19 L 6 19 Z M 14 5 L 18 5 L 18 19 L 14 19 Z"/></svg>
		</button>
	</div>
</section>
