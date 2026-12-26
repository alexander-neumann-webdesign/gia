<?php
/**
 * Form in several steps. The nested Form sends it, see Form.php for the other half in functions.php.
 *
 * get_template_part('template-parts/project-form');
 *
 * Refs inside of a nested component need the prefix "MultiStepForm:". Without the nested Form, the
 * browser submits the form and the prefix can be left out.
 */

$options = [
	'scrollToTopOnStep' => false,
];

$form_options = [
	'ajaxUrl' => admin_url('admin-ajax.php'),
	'action'  => 'project_form',
];

$steps = [__('You', 'anweb'), __('Project', 'anweb'), __('Check', 'anweb')];
?>

<div data-component="MultiStepForm" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div data-component="Form" data-options="<?= esc_attr(wp_json_encode($form_options)) ?>">
		<div class="step-indicators">
			<?php foreach ($steps as $i => $step) : ?>
				<button type="button" class="step-indicator" data-ref="MultiStepForm:stepIndicator"><?= esc_html(($i + 1) . '. ' . $step) ?></button>
			<?php endforeach ?>
		</div>
		<form data-ref="form" method="post">
			<?php wp_nonce_field('project_form') ?>
			<div data-ref="MultiStepForm:step">
				<div class="form-group">
					<label for="ms_name"><?= esc_html__('Name', 'anweb') ?></label>
					<input type="text" id="ms_name" name="ms_name" autocomplete="name" required>
				</div>
				<div class="form-group">
					<label for="ms_email"><?= esc_html__('Email', 'anweb') ?></label>
					<input type="email" id="ms_email" name="ms_email" autocomplete="email" required>
				</div>
				<div class="step-buttons">
					<button type="button" class="btn" data-ref="MultiStepForm:nextBtn"><?= esc_html__('Next', 'anweb') ?></button>
				</div>
			</div>
			<div data-ref="MultiStepForm:step" hidden>
				<div class="form-group">
					<label for="ms_date"><?= esc_html__('Start', 'anweb') ?></label>
					<input type="date" id="ms_date" name="ms_date">
				</div>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn"><?= esc_html__('Previous', 'anweb') ?></button>
					<button type="button" class="btn" data-ref="MultiStepForm:nextBtn"><?= esc_html__('Next', 'anweb') ?></button>
				</div>
			</div>
			<div data-ref="MultiStepForm:step" hidden>
				<label class="form-check">
					<input type="checkbox" name="ms_terms" required> <?= esc_html__('I have read the privacy policy', 'anweb') ?>
				</label>
				<div class="step-buttons">
					<button type="button" class="btn btn--quiet" data-ref="MultiStepForm:prevBtn"><?= esc_html__('Previous', 'anweb') ?></button>
					<button type="submit" class="btn" data-ref="submitBtn"><?= esc_html__('Send', 'anweb') ?></button>
				</div>
			</div>
		</form>
		<div class="form-success" data-ref="successMessage" role="status" hidden><?= esc_html__('Thank you. You will hear from us within two days.', 'anweb') ?></div>
		<div class="form-error" data-ref="errorMessage" role="alert" hidden><?= esc_html__('That did not work. Please try again.', 'anweb') ?></div>
	</div>
</div>
