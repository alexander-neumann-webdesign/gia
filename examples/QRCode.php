<?php
/**
 * QR code that is drawn in the browser
 *
 * get_template_part('template-parts/qr-code');
 *
 * For a link to the current page: 'contents' => get_permalink(),
 */

$options = [
	'contents'   => 'https://github.com/alexander-neumann-webdesign/gia',
	'typeNumber' => 0,
];
?>

<div data-component="QRCode" data-options="<?= esc_attr(wp_json_encode($options)) ?>" role="img" aria-label="<?= esc_attr__('QR code', 'anweb') ?>"></div>
