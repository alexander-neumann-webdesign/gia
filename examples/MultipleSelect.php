<?php
/**
 * Select in which several options can be chosen. Without JavaScript it stays a normal one.
 *
 * get_template_part('template-parts/multiple-select', null, [
 *     'name'    => 'islands',
 *     'label'   => 'Islands',
 *     'choices' => ['norholm' => 'Norholm', 'tangen' => 'Tangen'],
 * ]);
 */

$name    = $args['name'] ?? '';
$label   = $args['label'] ?? '';
$choices = $args['choices'] ?? [];

$options = [
	'placeholder' => 'Choose some fruits',
	'filter'      => true,
];
?>

<label for="<?= esc_attr($name) ?>"><?= esc_html($label) ?></label>
<select id="<?= esc_attr($name) ?>" name="<?= esc_attr($name) ?>[]" multiple data-component="MultipleSelect" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<?php foreach ($choices as $value => $text) : ?>
		<option value="<?= esc_attr($value) ?>"><?= esc_html($text) ?></option>
	<?php endforeach ?>
</select>
