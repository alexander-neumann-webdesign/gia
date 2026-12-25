<?php
/**
 * Custom cursor. Once per page, e.g. in footer.php outside of the content.
 *
 * What it shows depends on attributes of the element below it:
 * data-cursor-text="Read more"   a text
 * data-cursor-img="image.jpg"    an image, data-cursor-video="video.mp4" a video
 * data-cursor-icon="icon-play"   a symbol of the SVG sprite on the page
 * data-magnetic                  the cursor takes the shape of the element and pulls it along
 * data-cursor-stick              the cursor sticks to the middle of the element
 */

$options = [];
?>

<div class="custom-cursor" data-component="CustomCursor" data-options="<?= esc_attr(wp_json_encode($options)) ?>" data-cursor-state="default" aria-hidden="true">
	<div class="custom-cursor__dot" data-ref="dot">
		<span class="custom-cursor__text" data-ref="text"></span>
		<div class="custom-cursor__media-box" data-ref="mediaBox"></div>
		<div class="custom-cursor__icon" data-ref="icon"></div>
	</div>
</div>
