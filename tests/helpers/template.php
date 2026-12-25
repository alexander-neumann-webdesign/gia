<?php
/**
 * Renders a template of examples/ without WordPress: php template.php <file> <args as JSON>
 * The functions do what matters for the markup, and no more.
 */

error_reporting(E_ALL);
set_error_handler(function ($level, $message, $file, $line) {
	throw new ErrorException($message, 0, $level, $file, $line);
});

function esc_attr($text) { return htmlspecialchars((string) $text, ENT_QUOTES); }
function esc_html($text) { return htmlspecialchars((string) $text, ENT_QUOTES); }
function esc_url($url) { return htmlspecialchars((string) $url, ENT_QUOTES); }
function __($text) { return $text; }
function esc_html__($text) { return esc_html($text); }
function esc_attr__($text) { return esc_attr($text); }
function wp_kses_post($html) { return $html; }
function wp_unslash($value) { return $value; }
function sanitize_text_field($text) { return trim(strip_tags((string) $text)); }
function sanitize_title($text) { return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($text)), '-'); }
function wp_json_encode($data) { return json_encode($data); }
function wp_unique_id($prefix = '') { static $id = 0; return $prefix . ++$id; }
function home_url($path = '') { return "https://example.com$path"; }
function admin_url($path = '') { return "https://example.com/wp-admin/$path"; }
function get_bloginfo() { return 'Skerry Line'; }
function get_locale() { return 'de_AT'; }
function wp_nonce_field($action) { echo '<input type="hidden" name="_wpnonce" value="' . esc_attr($action) . '">'; }
function wp_nav_menu($options) { echo '<nav><ul><li><a href="/">Start</a></li></ul></nav>'; }
function wp_get_attachment_url($id) { return "https://example.com/file-$id"; }
function wp_get_attachment_image_url($id) { return "https://example.com/image-$id.jpg"; }
function wp_get_attachment_image_src($id) { return ["https://example.com/image-$id.jpg", 1200, 800, false]; }
function wp_get_attachment_image($id, $size = '', $icon = false, $attributes = []) {
	$html = "<img src=\"https://example.com/image-$id.jpg\" width=\"1200\" height=\"800\" alt=\"\"";
	foreach ($attributes as $name => $value) {
		$html .= " $name=\"" . esc_attr($value) . '"';
	}
	return "$html>";
}

(function ($file, $args) {
	require $file;
})($argv[1], json_decode($argv[2], true));
