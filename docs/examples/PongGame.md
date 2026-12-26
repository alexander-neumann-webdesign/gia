<!-- Built by scripts/docs.mjs from demo/src/components/PongGame.mjs and examples/PongGame.php. Run `npm run build:docs` instead of editing it. -->

# PongGame

Pong against the computer, drawn on a canvas. It runs at the same speed on every display.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/PongGame.html) · Files: [PongGame.js](../../examples/PongGame.js), [PongGame.scss](../../examples/PongGame.scss), [PongGame.php](../../examples/PongGame.php) · [How to use an example](readme.md#use-an-example)

## Markup

```html
<section class="pong-section" data-component="PongGame">
	<canvas class="pong-canvas" data-ref="canvas" aria-hidden="true"></canvas>
	<div class="pong-content">
		<div class="pong-scoreboard">
			<div><span>You</span> <span class="score" data-ref="playerScoreDisplay">0</span></div>
			<div><span>Computer</span> <span class="score" data-ref="aiScoreDisplay">0</span></div>
		</div>
		<button type="button" class="pong-pause-btn" data-ref="pauseToggle" aria-label="Pause the game">
			<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path style="transition: d 0.3s ease" d="M 6 5 L 10 5 L 10 19 L 6 19 Z M 14 5 L 18 5 L 18 19 L 14 19 Z"/></svg>
		</button>
	</div>
</section>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `ballSpeed` | number (px) | `5` | Distance in a sixtieth of a second. Counts from the next serve. |
| `aiSpeed` | number (px) | `4` | How fast the computer moves. As fast as the ball, and it never misses. |
| `paddleHeight` | number (px) | `100` | Length of both paddles. |
| `paddleWidth` | number (px) | `10` | Their thickness. |
| `paddlePadding` | number (px) | `20` | Their distance from the edge. |
| `ballSize` | number (px) | `10` | Diameter of the ball. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-ball-speed`.

## Variants

**Unfair**: `data-options='{"ballSpeed":11,"aiSpeed":9,"paddleHeight":70}'`

## WordPress

From the head of `examples/PongGame.php`:

```text
Pong against the computer. The mouse or a finger moves the left paddle.

get_template_part('template-parts/pong');
```
