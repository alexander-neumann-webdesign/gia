<?php
/**
 * Map with markers
 *
 * get_template_part('template-parts/map', null, [
 *     'locations' => [
 *         ['lng' => 12.5503, 'lat' => 55.6660, 'title' => 'Copenhagen'],
 *     ],
 * ]);
 */

$locations = $args['locations'] ?? [];

$options = [
	'locations'        => $locations,
	'projection'       => 'globe',
	'initialZoomLevel' => 1.5,
];
?>

<div data-component="MapLibreMap" data-options="<?= esc_attr(wp_json_encode($options)) ?>"></div>
