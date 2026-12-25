<?php
/**
 * Field for files that can be dropped onto it, for use in a form
 *
 * get_template_part('template-parts/upload-field', null, [
 *     'name'   => 'documents',
 *     'accept' => '.pdf,image/*',
 * ]);
 */

$name   = $args['name'] ?? 'files';
$accept = $args['accept'] ?? '';

$options = [];
?>

<div class="form-dropzone" data-component="UploadField" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<input type="file" id="<?= esc_attr($name) ?>" name="<?= esc_attr($name) ?>[]" accept="<?= esc_attr($accept) ?>" multiple>
	<label class="form-dropzone-label" for="<?= esc_attr($name) ?>"><?= esc_html__('Drop files here, or click to choose', 'anweb') ?></label>
</div>
