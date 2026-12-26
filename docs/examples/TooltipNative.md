<!-- Built by scripts/docs.mjs from demo/src/components/TooltipNative.mjs and examples/TooltipNative.php. Run `npm run build:docs` instead of editing it. -->

# TooltipNative

A tooltip without a library, placed by CSS anchor positioning. In a group, one tooltip glides from element to element.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/TooltipNative.html) · Files: [TooltipNative.js](../../examples/TooltipNative.js), [TooltipNative.scss](../../examples/TooltipNative.scss), [TooltipNative.php](../../examples/TooltipNative.php) · [How to use an example](readme.md#use-an-example)

- Browsers without the Popover API or CSS anchor positioning get the same from a few lines of JavaScript.

## Markup

```html
<!-- Elements with the same data-tooltip-group share one tooltip -->
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Name, email and photo" data-tooltip-group="account" data-position="top">Profile</button>
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Who has access to the project" data-tooltip-group="account" data-position="top">Team</button>
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Invoices and payment methods" data-tooltip-group="account" data-position="top">Billing</button>
```

## Options

None.

## Values in the markup

| Where | Type | In the example | Description |
| --- | --- | --- | --- |
| `data-position` | `"top"`, `"right"`, `"bottom"`, `"left"` | `top` | The side it prefers. |

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--tooltip-duration` | `0.4s` | Time it takes to reach the next element of the group. |

## Variants

**One for each**

```html
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Name, email and photo" data-position="top">Profile</button>
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Who has access to the project" data-position="top">Team</button>
<button type="button" class="btn" data-component="TooltipNative" data-tooltip="Invoices and payment methods" data-position="top">Billing</button>
```

## WordPress

From the head of `examples/TooltipNative.php`:

```text
Buttons that share one tooltip, which moves from button to button

get_template_part('template-parts/tooltip-group', null, [
    'items' => [
        ['text' => 'Profile', 'tooltip' => 'Name, email and photo'],
    ],
]);

Without data-tooltip-group every button has a tooltip of its own.
```
