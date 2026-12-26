<!-- Built by scripts/docs.mjs from demo/src/components/MatterPhysicsBackground.mjs and examples/MatterPhysicsBackground.php. Run `npm run build:docs` instead of editing it. -->

# MatterPhysicsBackground

Shapes that fall, bounce and can be thrown around behind the content of a section. It rests while it can't be seen.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/MatterPhysicsBackground.html) · Files: [MatterPhysicsBackground.js](../../examples/MatterPhysicsBackground.js), [MatterPhysicsBackground.scss](../../examples/MatterPhysicsBackground.scss), [MatterPhysicsBackground.php](../../examples/MatterPhysicsBackground.php) · [How to use an example](readme.md#use-an-example)

**Needs** Matter.js, which is loaded on demand. Put the [tags of the library](#library) on the page.

- Moves at the same speed at every refresh rate.

## Markup

```html
<section class="physics-section" data-component="MatterPhysicsBackground" data-options='{"colors":["#3355ff","#8ea2ff","#ff6f7d","#ffb93d","#22c08b"]}'>
	<canvas class="physics-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="physics-content">
		<h2>Playful by nature</h2>
		<p>Pick up a shape, throw it, or click for another one.</p>
		<!-- WCAG 2.2.2: everything that moves for longer than five seconds can be stopped -->
		<button type="button" class="btn" data-ref="pauseToggle">Pause</button>
	</div>
</section>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<script id="matter-js-script" data-src="https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `shapeSize` | number (px) | `40` | Size of the shapes. Each is a little different. |
| `restitution` | number | `0.8` | How much they bounce. Above 1 they never stop. |
| `density` | number | `0.04` | How heavy they are when they hit each other. |
| `cursorSize` | number (px) | `20` | How large the mouse is that pushes them away. |
| `colors` | array | `[]` | The colours of the shapes. Without any, each has a random one. |
| `wallThickness` | number (px) | `60` | Outside of the section. More of it stops very fast shapes. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-shape-size`. Lists only work as JSON.

## Variants

**Heavy**: `data-options='{"shapeSize":80,"restitution":0.1,"colors":["#3355ff","#8ea2ff","#ff6f7d","#ffb93d","#22c08b"]}'`

**Rubber**: `data-options='{"shapeSize":24,"restitution":1,"cursorSize":60,"colors":["#3355ff","#8ea2ff","#ff6f7d","#ffb93d","#22c08b"]}'`

## WordPress

From the head of `examples/MatterPhysicsBackground.php`:

```text
Section with shapes that fall down behind the content

get_template_part('template-parts/physics-section', null, [
    'title' => 'Playful by nature',
    'text'  => 'Click to drop more shapes.',
]);
```
