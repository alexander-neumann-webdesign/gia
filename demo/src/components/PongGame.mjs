export default {
	name: "PongGame",
	description: "Pong against the computer, drawn on a canvas. It runs at the same speed on every display.",
	icon: `<rect class="f" x="14" y="8" width="68" height="48" rx="3" stroke="none"/><path d="M48 12v40" stroke="var(--paper)" stroke-dasharray="4 5"/><path d="M22 20v16M74 28v16" stroke="var(--paper)" stroke-width="4"/><circle class="af" cx="60" cy="24" r="5"/>`,
	layout: "bare",
	height: 480,
	hint: "Move the mouse up and down over the preview. All options change during the game.",
	options: {
		ballSpeed: { default: 5, min: 1, max: 20, step: 0.5, unit: "px", live: true, description: "Distance in a sixtieth of a second. Counts from the next serve." },
		aiSpeed: { default: 4, min: 0.5, max: 20, step: 0.5, unit: "px", live: true, description: "How fast the computer moves. As fast as the ball, and it never misses." },
		paddleHeight: { default: 100, min: 20, max: 300, step: 10, unit: "px", live: true, description: "Length of both paddles." },
		paddleWidth: { default: 10, min: 4, max: 40, step: 2, unit: "px", live: true, description: "Their thickness." },
		paddlePadding: { default: 20, min: 0, max: 120, step: 5, unit: "px", live: true, description: "Their distance from the edge." },
		ballSize: { default: 10, min: 4, max: 60, step: 2, unit: "px", live: true, description: "Diameter of the ball." },
	},
	presets: [
		{ name: "Normal", options: {} },
		{ name: "Unfair", options: { ballSpeed: 11, aiSpeed: 9, paddleHeight: 70 } },
	],
	html: `<section class="pong-section" data-component="PongGame" {{options}}>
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
</section>`,
	css: `.pong-section { min-height: 100vh; }`,
};
