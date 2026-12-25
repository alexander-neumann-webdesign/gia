<?php
/**
 * List of tasks, stored in the browser of the visitor
 *
 * get_template_part('template-parts/todo-app');
 */

$options = [];
?>

<div class="todo-app" data-component="TodoApp" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<!-- Tells screen readers what has changed -->
	<div class="visually-hidden" data-ref="announcer" aria-live="polite"></div>
	<form class="todo-form" data-ref="form">
		<label class="visually-hidden" for="new-todo"><?= esc_html__('New task', 'anweb') ?></label>
		<input type="text" class="todo-input" id="new-todo" data-ref="input" placeholder="<?= esc_attr__('What needs to be done?', 'anweb') ?>" required>
		<button type="submit" class="btn todo-submit-btn"><?= esc_html__('Add', 'anweb') ?></button>
	</form>
	<ul class="todo-list" data-ref="list" aria-label="<?= esc_attr__('Tasks', 'anweb') ?>"></ul>
	<p class="todo-empty"><?= esc_html__('Nothing to do.', 'anweb') ?></p>
</div>
