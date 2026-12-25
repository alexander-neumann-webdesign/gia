<?php
/**
 * Map with markers, drawn from images
 *
 * get_template_part('template-parts/osm-map', null, [
 *     'locations' => [
 *         ['lat' => 51.5050, 'lng' => -0.0900, 'title' => 'London'],
 *     ],
 * ]);
 */

$locations = $args['locations'] ?? [];

$options = [
	'locations'        => $locations,
	'initialZoomLevel' => 12,
	'useAnimatedDot'   => true,
];
?>

<div data-component="OpenStreetMap" data-options="<?= esc_attr(wp_json_encode($options)) ?>"></div>
