<!-- Built by scripts/docs.mjs from demo/src/components/UploadField.mjs and examples/UploadField.php. Run `npm run build:docs` instead of editing it. -->

# UploadField

A field that files can be dropped onto. They are listed below each other, and each can be removed again before the form is sent.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/UploadField.html) · Files: [UploadField.js](../../examples/UploadField.js), [UploadField.scss](../../examples/UploadField.scss), [UploadField.php](../../examples/UploadField.php) · [How to use an example](readme.md#use-an-example)

- Dropped files have to match the `accept` attribute too. The others are named in a message.

## Markup

```html
<div class="form-dropzone" data-component="UploadField">
	<input type="file" id="files" name="files[]" accept="image/*,.pdf" multiple>
	<label class="form-dropzone-label" for="files">Drop files here, or click to choose</label>
</div>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `addMoreFilesText` | string | `"+ Add more files"` | The button below the list. |
| `removeFileText` | string | `"🗑️"` | The button next to every file. Its name for screen readers contains the name of the file. |
| `wrongTypeText` | string | `"This type of file is not accepted:"` | Shown with the names of dropped files that accept doesn't allow. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-add-more-files-text`.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `accept` | string | `image/*,.pdf` | The types of files that can be chosen or dropped, like in every file input. Empty is all of them. |

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--dropzone-padding` | `2rem` | Space around the label. |

## WordPress

From the head of `examples/UploadField.php`:

```text
Field for files that can be dropped onto it, for use in a form

get_template_part('template-parts/upload-field', null, [
    'name'   => 'documents',
    'accept' => '.pdf,image/*',
]);
```
