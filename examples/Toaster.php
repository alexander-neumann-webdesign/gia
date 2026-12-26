<?php
/**
 * The list that all toasts of a page appear in. Once per page, e.g. in footer.php.
 *
 * Any script can add a toast:
 * gia.eventbus.emit('toast', { title: 'Saved', description: 'The changes are online.', type: 'success' });
 */

$options = [];
?>

<ol class="gia-toaster" data-component="Toaster" data-options="<?= esc_attr(wp_json_encode($options)) ?>"></ol>
