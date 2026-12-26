<!-- Built by scripts/docs.mjs from demo/src/components/QRCode.mjs and examples/QRCode.php. Run `npm run build:docs` instead of editing it. -->

# QRCode

Draws a QR code as an SVG in the browser, so nothing has to be generated on the server.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/QRCode.html) · Files: [QRCode.js](../../examples/QRCode.js), [QRCode.scss](../../examples/QRCode.scss), [QRCode.php](../../examples/QRCode.php) · [How to use an example](readme.md#use-an-example)

**Needs** qrcode-generator, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<div data-component="QRCode" data-options='{"contents":"https://github.com/alexander-neumann-webdesign/gia","typeNumber":0}' role="img" aria-label="QR code"></div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="qrcode-generator-js" data-src="https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `contents` | string | `"https://example.com"` | The text or the link in the code. |
| `typeNumber` | number | `4` | Size of the grid. 0 takes the smallest one the text fits into, a number that is too small is an error. |
| `errorCorrectionLevel` | `"L"`, `"M"`, `"Q"`, `"H"` | `"L"` | How much of the code may be damaged: 7, 15, 25 or 30 %. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-contents`.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--qr-size` | `220px` | Width with its border. |

## Variants

**Wi-Fi**: `data-options='{"contents":"WIFI:T:WPA;S:Formwerk Guest;P:hello-world;;","typeNumber":0,"errorCorrectionLevel":"Q"}'`

## WordPress

From the head of `examples/QRCode.php`:

```text
QR code that is drawn in the browser

get_template_part('template-parts/qr-code');

For a link to the current page: 'contents' => get_permalink(),
```
