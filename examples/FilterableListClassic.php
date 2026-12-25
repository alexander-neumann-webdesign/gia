<?php
/**
 * List that can be filtered and sorted
 *
 * get_template_part('template-parts/filterable-list', null, [
 *     'items' => [
 *         ['name' => 'Apple', 'shape' => 'circle', 'color' => 'red', 'price' => 10],
 *     ],
 * ]);
 *
 * Every data attribute of an item can be a filter: data-filter-type="shape" compares data-shape.
 */

$items  = $args['items'] ?? [];
$shapes = array_unique(array_column($items, 'shape'));
$colors = array_unique(array_column($items, 'color'));

$options = [
	'defaultSort' => 'name:asc',
];

// The filters in the URL also count on the server. Otherwise all items would be seen for a moment, until
// the component has hidden those that don't match.
$filters = [];
foreach (['shape', 'color'] as $type) {
	$value = sanitize_text_field(wp_unslash($_GET["filter-$type"] ?? ''));
	if ($value !== '') {
		$filters[$type] = explode(',', $value);
	}
}
$is_hidden = function ($item) use ($filters) {
	foreach ($filters as $type => $values) {
		if (!in_array($item[$type], $values, true)) {
			return true;
		}
	}
	return false;
};
?>

<div data-component="FilterableListClassic" data-options="<?= esc_attr(wp_json_encode($options)) ?>">
	<div class="controls">
		<div class="filter-buttons">
			<button type="button" data-ref="filter" data-filter-type="shape" data-filter-value="*"><?= esc_html__('All shapes', 'anweb') ?></button>
			<?php foreach ($shapes as $shape) : ?>
				<button type="button" data-ref="filter" data-filter-type="shape" data-filter-value="<?= esc_attr($shape) ?>"><?= esc_html(ucfirst($shape)) ?></button>
			<?php endforeach ?>
		</div>
		<select data-ref="filter" data-filter-type="color" aria-label="<?= esc_attr__('Colour', 'anweb') ?>">
			<option value=""><?= esc_html__('All colours', 'anweb') ?></option>
			<?php foreach ($colors as $color) : ?>
				<option value="<?= esc_attr($color) ?>"><?= esc_html(ucfirst($color)) ?></option>
			<?php endforeach ?>
		</select>
		<input type="text" data-ref="filter" data-filter-type="name-includes" placeholder="<?= esc_attr__('Search by name', 'anweb') ?>" aria-label="<?= esc_attr__('Search by name', 'anweb') ?>">
		<select data-ref="sorter" aria-label="<?= esc_attr__('Sort by', 'anweb') ?>">
			<option value="name:asc"><?= esc_html__('Name (A-Z)', 'anweb') ?></option>
			<option value="name:desc"><?= esc_html__('Name (Z-A)', 'anweb') ?></option>
			<option value="price:asc"><?= esc_html__('Price (low to high)', 'anweb') ?></option>
			<option value="price:desc"><?= esc_html__('Price (high to low)', 'anweb') ?></option>
		</select>
	</div>
	<div class="results-announcer" data-ref="announcer" aria-live="polite">
		<span data-ref="announcerSingular" hidden><span data-ref="announcerCount">1</span> <?= esc_html__('item', 'anweb') ?></span>
		<span data-ref="announcerPlural"><span data-ref="announcerCount"><?= count($items) ?></span> <?= esc_html__('items', 'anweb') ?></span>
		<span data-ref="announcerEmpty" hidden><?= esc_html__('Nothing matches.', 'anweb') ?> <button type="button" class="btn btn--quiet" data-ref="resetBtn"><?= esc_html__('Reset filters', 'anweb') ?></button></span>
	</div>
	<div class="grid" data-ref="container">
		<?php foreach ($items as $item) : ?>
			<article class="item" data-ref="item" data-name="<?= esc_attr($item['name']) ?>" data-shape="<?= esc_attr($item['shape']) ?>" data-color="<?= esc_attr($item['color']) ?>" data-price="<?= esc_attr($item['price']) ?>" <?= $is_hidden($item) ? 'hidden' : '' ?>>
				<div class="shape-visual" data-shape="<?= esc_attr($item['shape']) ?>" data-color="<?= esc_attr($item['color']) ?>"></div>
				<span class="item-name"><?= esc_html($item['name']) ?></span>
				<span class="price-tag"><?= esc_html($item['price']) ?> €</span>
			</article>
		<?php endforeach ?>
	</div>
	<!-- For maxItemCount -->
	<button type="button" class="btn btn--quiet show-more" data-ref="showMoreBtn"><span data-ref="showMoreBtnCount"></span> <?= esc_html__('more', 'anweb') ?></button>
</div>
