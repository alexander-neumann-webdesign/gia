<?php
/**
 * Accordion with the structured data of a FAQ page
 *
 * get_template_part('template-parts/accordion', null, [
 *     'items' => [
 *         ['question' => 'How long does a project take?', 'answer' => '<p>Between four and twelve weeks.</p>'],
 *     ],
 * ]);
 */

$items = $args['items'] ?? [];

$options = [];
?>

<div class="accordion" itemscope itemtype="https://schema.org/FAQPage">
	<?php foreach ($items as $item) : ?>
		<details data-component="Accordion" id="<?= esc_attr(sanitize_title($item['question'])) ?>" data-options="<?= esc_attr(wp_json_encode($options)) ?>" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
			<summary><span itemprop="name"><?= esc_html($item['question']) ?></span></summary>
			<div class="content" itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">
				<div itemprop="text"><?= wp_kses_post($item['answer']) ?></div>
			</div>
		</details>
	<?php endforeach ?>
</div>
