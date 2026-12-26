<!-- Built by scripts/docs.mjs from demo/src/components/MultipleSelect.mjs and examples/MultipleSelect.php. Run `npm run build:docs` instead of editing it. -->

# MultipleSelect

Turns a select with several choices into a list of checkboxes, with a search field if there are many.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/MultipleSelect.html) · Files: [MultipleSelect.js](../../examples/MultipleSelect.js), [MultipleSelect.scss](../../examples/MultipleSelect.scss), [MultipleSelect.php](../../examples/MultipleSelect.php) · [How to use an example](readme.md#use-an-example)

**Needs** multiple-select-vanilla, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<label for="fruits">Favourite fruits</label>
<select id="fruits" name="fruits[]" multiple data-component="MultipleSelect" data-options='{"placeholder":"Choose some fruits","filter":true}'>
	<option value="apple" selected>Apples</option>
	<option value="banana">Bananas</option>
	<option value="cherry">Cherries</option>
	<option value="mango">Mangos</option>
	<option value="orange">Oranges</option>
</select>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<link id="multiple-select-css" rel="stylesheet" data-href="https://unpkg.com/multiple-select-vanilla@4.4.1/dist/styles/css/multiple-select.css">
<script id="multiple-select-js" type="module" data-src="https://unpkg.com/multiple-select-vanilla@4.4.1/dist/browser/multiple-select.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | string | `""` | What it says while nothing is chosen. |
| `filter` | boolean | `false` | Adds a search field. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-placeholder`.

Also every other option of multiple-select-vanilla, e.g. single, selectAll or maxHeight.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--select-height` | `46px` | Height of the closed field. |

## Variants

**Plain**: `data-options='{"placeholder":"Choose some fruits"}'`

## WordPress

From the head of `examples/MultipleSelect.php`:

```text
Select in which several options can be chosen. Without JavaScript it stays a normal one.

get_template_part('template-parts/multiple-select', null, [
    'name'    => 'topics',
    'label'   => 'Topics',
    'choices' => ['design' => 'Design', 'code' => 'Code'],
]);
```
