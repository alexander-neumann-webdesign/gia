<!-- Built by scripts/docs.mjs from demo/src/components/Tabs.mjs and examples/Tabs.php. Run `npm run build:docs` instead of editing it. -->

# Tabs

Tabs with arrow key navigation. The panels slide and fade into each other, and a link with the ID of a tab opens it.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/Tabs.html) · Files: [Tabs.js](../../examples/Tabs.js), [Tabs.scss](../../examples/Tabs.scss), [Tabs.php](../../examples/Tabs.php) · [How to use an example](readme.md#use-an-example)

- Changes the panels without an animation if the visitor prefers reduced motion.

## Markup

```html
<div data-component="Tabs">
	<div data-ref="tabList" role="tablist" aria-orientation="horizontal" aria-label="Plans">
		<button type="button" data-ref="tab" role="tab" id="tab-features" aria-controls="panel-features" aria-selected="true">Features</button>
		<button type="button" data-ref="tab" role="tab" id="tab-pricing" aria-controls="panel-pricing" aria-selected="false" tabindex="-1">Pricing</button>
		<button type="button" data-ref="tab" role="tab" id="tab-support" aria-controls="panel-support" aria-selected="false" tabindex="-1">Support</button>
	</div>
	<div class="tab-panels">
		<div data-ref="panel" role="tabpanel" id="panel-features" aria-labelledby="tab-features">
			<h3>Everything in one place</h3>
			<p>Pages, forms, redirects and statistics share one interface, so nobody has to remember five logins.</p>
			<p>New features arrive every two weeks, and nothing changes its place overnight.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-pricing" aria-labelledby="tab-pricing" hidden>
			<h3>One price per website</h3>
			<p>29 euros a month, with as many people as you like. The first 14 days are free.</p>
		</div>
		<div data-ref="panel" role="tabpanel" id="panel-support" aria-labelledby="tab-support" hidden>
			<h3>Answers from people</h3>
			<p>On working days you hear back within two hours, from somebody who can look at the problem right away.</p>
		</div>
	</div>
</div>
```

## Options

None.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `aria-orientation` | `"horizontal"`, `"vertical"` | `horizontal` | Also decides which arrow keys change the tab. |

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--tabs-duration` | `0.3s` | Time the marker needs to reach the next tab. |

## Variants

**Vertical**: `aria-orientation` is `vertical`

## WordPress

From the head of `examples/Tabs.php`:

```text
Tabs

get_template_part('template-parts/tabs', null, [
    'label' => 'Plans',
    'items' => [
        ['title' => 'Features', 'content' => '<p>Everything in one place.</p>'],
    ],
]);
```
