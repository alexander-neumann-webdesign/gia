<?php
/**
 * Contact form that is sent without leaving the page
 *
 * get_template_part('template-parts/contact-form');
 *
 * The other half, for functions.php:
 *
 * function contact_form() {
 *     check_ajax_referer('contact_form');
 *     $name = sanitize_text_field(wp_unslash($_POST['name'] ?? ''));
 *     $message = sanitize_textarea_field(wp_unslash($_POST['message'] ?? ''));
 *     $is_sent = wp_mail(get_option('admin_email'), "Message from $name", $message);
 *     $is_sent ? wp_send_json_success() : wp_send_json_error();
 * }
 * add_action('wp_ajax_contact_form', 'contact_form');
 * add_action('wp_ajax_nopriv_contact_form', 'contact_form');
 */

$options = [
	'ajaxUrl' => admin_url('admin-ajax.php'),
	'action'  => 'contact_form',
];
?>

<div data-component="Form" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<form data-ref="form" method="post" enctype="multipart/form-data">
		<?php wp_nonce_field('contact_form') ?>
		<div class="form-group">
			<label for="name"><?= esc_html__('Name', 'anweb') ?></label>
			<input type="text" id="name" name="name" autocomplete="name" required>
			<p class="form-message" data-ref="fieldMessage" data-for="name"></p>
		</div>
		<div class="form-group">
			<label for="email"><?= esc_html__('Email', 'anweb') ?></label>
			<input type="email" id="email" name="email" autocomplete="email" required data-error="<?= esc_attr__('Enter an address like ada@example.com', 'anweb') ?>">
			<p class="form-message" data-ref="fieldMessage" data-for="email"></p>
		</div>
		<label class="form-check">
			<input type="checkbox" name="callback" value="yes"> <?= esc_html__('Call me back', 'anweb') ?>
		</label>
		<!-- Only shown, required and sent when the checkbox is ticked -->
		<div class="form-group" data-condition="callback:yes">
			<label for="phone"><?= esc_html__('Phone', 'anweb') ?></label>
			<input type="tel" id="phone" name="phone" autocomplete="tel" required>
			<p class="form-message" data-ref="fieldMessage" data-for="phone"></p>
		</div>
		<div class="form-group">
			<label for="message"><?= esc_html__('Message', 'anweb') ?></label>
			<textarea id="message" name="message" rows="4" required></textarea>
			<p class="form-message" data-ref="fieldMessage" data-for="message"></p>
		</div>
		<button type="submit" class="btn" data-ref="submitBtn"><?= esc_html__('Send', 'anweb') ?></button>
	</form>
	<div class="form-success" data-ref="successMessage" role="status" hidden><?= esc_html__('Thank you. You will hear from us within two days.', 'anweb') ?></div>
	<div class="form-error" data-ref="errorMessage" role="alert" hidden><?= esc_html__('That did not work. Please try again.', 'anweb') ?></div>
</div>
