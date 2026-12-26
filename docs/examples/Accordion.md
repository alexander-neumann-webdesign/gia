<!-- Built by scripts/docs.mjs from demo/src/components/Accordion.mjs and examples/Accordion.php. Run `npm run build:docs` instead of editing it. -->

# Accordion

Questions and answers in native details elements, animated to their real height. A link with the ID of an item opens it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Accordion.html) · Files: [Accordion.js](../../examples/Accordion.js), [Accordion.scss](../../examples/Accordion.scss), [Accordion.php](../../examples/Accordion.php) · [How to use an example](readme.md#use-an-example)

- Opens and closes without an animation if the visitor prefers reduced motion.

## Markup

```html
<div class="accordion">
	<details data-component="Accordion" id="faq-1" open>
		<summary>How long does a project take?</summary>
		<div class="content">
			<p>Between four and twelve weeks, depending on the size. You see the first working version after ten days.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-2">
		<summary>Can we edit the content ourselves?</summary>
		<div class="content">
			<p>Yes, all of it. Texts, images and pages are changed in WordPress, without touching the design.</p>
		</div>
	</details>
	<details data-component="Accordion" id="faq-3">
		<summary>What happens after the launch?</summary>
		<div class="content">
			<p>Updates, backups and small changes are part of the maintenance. You can cancel it every month.</p>
		</div>
	</details>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `closeOthers` | boolean | `false` | Only one item of a group stays open. |
| `group` | any or `null` | `null` | Joins items that don't have the same parent element into one group. |
| `icon` | `"plus"`, `"arrow"`, `"none"` | `"plus"` | The icon that is added to every summary. |
| `animationDuration` | number (ms) | `500` | Only for browsers without interpolate-size, which JavaScript has to animate. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-close-others`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--accordion-duration` | `0.4s` | Time it takes to open and close. |

## Variants

**One at a time**: `data-options='{"closeOthers":true,"icon":"arrow"}'`

## WordPress

From the head of `examples/Accordion.php`:

```text
Accordion with the structured data of a FAQ page

get_template_part('template-parts/accordion', null, [
    'items' => [
        ['question' => 'How long does a project take?', 'answer' => '<p>Between four and twelve weeks.</p>'],
    ],
]);
```
