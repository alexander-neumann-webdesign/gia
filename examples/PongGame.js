class PongGame extends gia.Component {
	constructor(element) {
		super(element);

		this.ref = {
			canvas: null,
			playerScoreDisplay: null,
			aiScoreDisplay: null,
			pauseToggle: null,
		};

		this.options = {
			paddleWidth: 10,
			paddleHeight: 100,
			ballSize: 10,
			ballSpeed: 5,
			aiSpeed: 4,
			paddlePadding: 20,
		};

		this.setState({
			playerScore: 0,
			aiScore: 0,
			isPaused: false,
		});

		// Game state
		this.ctx = null;
		this.width = 0;
		this.height = 0;
		this.playerY = 0;
		this.aiY = 0;
		this.ballX = 0;
		this.ballY = 0;
		this.ballVelocityX = 0;
		this.ballVelocityY = 0;
		this.animationFrameId = null;
		this.isVisible = false;

		// Check for reduced motion preference
		this.prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	mount() {
		if (!this.ref.canvas) {
			console.error("PongGame requires a canvas element ref.");
			return;
		}

		this.ctx = this.ref.canvas.getContext("2d");

		// Initial setup
		this.setState({ isPaused: this.prefersReducedMotion });

		// Use ResizeObserver for responsive canvas sizing
		this.observeResize(this.element, this.handleResize);

		// Also observe body to catch layout shifts from above elements (like Accordions)
		this.observeResize(document.body, this.handleBodyResize);

		// Use IntersectionObserver to pause when off-screen
		this.observeIntersection(this.element, this.handleIntersection, { threshold: 0 });

		// Event listeners (methods are bound automatically, and the listeners are removed on destroy)
		this.listen("pointermove", this.handlePointerMove);
		this.listen(this.ref.pauseToggle, "click", this.togglePause);

		// Initialize state
		this.resetBall();
	}

	unmount() {
		this.stopGameLoop();
	}

	handleResize(entries) {
		const entry = entries[0];
		const isFirst = this.width === 0;
		// Cache layout dimensions to avoid getBoundingClientRect in hot paths
		this.width = entry.contentRect.width;
		this.height = entry.contentRect.height;
		this.offsetTop = this.element.getBoundingClientRect().top + window.scrollY;

		// Reset paddles and ball to new dimensions if they go out of bounds
		this.playerY = Math.min(this.playerY, this.height - this.options.paddleHeight);
		this.aiY = Math.min(this.aiY, this.height - this.options.paddleHeight);

		if (isFirst || this.ballX > this.width || this.ballY > this.height) {
			this.resetBall();
		}

		// Sharp on every display: the canvas has as many pixels as the screen, the game keeps using CSS pixels.
		// Resizing clears the canvas, so it is drawn again right away, before the browser paints.
		const pixelRatio = window.devicePixelRatio || 1;
		this.ref.canvas.width = Math.round(this.width * pixelRatio);
		this.ref.canvas.height = Math.round(this.height * pixelRatio);
		this.ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

		// The game is drawn in the colours that the element has in the stylesheet
		const { color, backgroundColor } = getComputedStyle(this.element);
		this.color = color;
		this.backgroundColor = backgroundColor;
		this.draw(); // Force a draw on resize even if paused
	}

	handleBodyResize() {
		// Update offsetTop when body size changes (e.g. accordion opens above us)
		this.offsetTop = this.element.getBoundingClientRect().top + window.scrollY;
	}

	handleIntersection(entries) {
		const entry = entries[0];
		this.isVisible = entry.isIntersecting;
		this.updateGameLoopState();
	}

	handlePointerMove(e) {
		let y = e.pageY - this.offsetTop;

		y = y - this.options.paddleHeight / 2;

		// Clamp to screen bounds
		y = Math.max(0, Math.min(y, this.height - this.options.paddleHeight));
		this.playerY = y;
	}

	togglePause() {
		this.setState({ isPaused: !this.state.isPaused });
	}

	stateChange(stateChanges) {
		if ("isPaused" in stateChanges) {
			this.updateGameLoopState();

			// Update aria labels / button text
			if (this.ref.pauseToggle) {
				const label = this.state.isPaused ? "Play Background Animation" : "Pause Background Animation";
				const svgPath = this.ref.pauseToggle.querySelector("path");
				const playD = "M 8 5 V 19 L 19 12 Z M 8 5 V 19 L 19 12 Z";
				const pauseD = "M 6 5 L 10 5 L 10 19 L 6 19 Z M 14 5 L 18 5 L 18 19 L 14 19 Z";
				const d = this.state.isPaused ? playD : pauseD;

				this.ref.pauseToggle.setAttribute("aria-label", label);
				this.ref.pauseToggle.setAttribute("title", label);
				if (svgPath) {
					svgPath.setAttribute("d", d);
				}
			}
		}

		if ("playerScore" in stateChanges && this.ref.playerScoreDisplay) {
			this.ref.playerScoreDisplay.textContent = stateChanges.playerScore;
		}

		if ("aiScore" in stateChanges && this.ref.aiScoreDisplay) {
			this.ref.aiScoreDisplay.textContent = stateChanges.aiScore;
		}
	}

	updateGameLoopState() {
		if (this.isVisible && !this.state.isPaused) {
			if (!this.animationFrameId) {
				this.lastTime = null;
				this.animationFrameId = requestAnimationFrame(this.gameLoop);
			}
		} else {
			this.stopGameLoop();
		}
	}

	stopGameLoop() {
		if (this.animationFrameId) {
			cancelAnimationFrame(this.animationFrameId);
			this.animationFrameId = null;
		}
	}

	resetBall() {
		this.ballX = this.width / 2;
		this.ballY = this.height / 2;

		// Send ball towards the player who just got scored on (or random at start)
		const dirX = Math.random() > 0.5 ? 1 : -1;
		const dirY = Math.random() > 0.5 ? 1 : -1;

		this.ballVelocityX = this.options.ballSpeed * dirX;
		this.ballVelocityY = this.options.ballSpeed * 0.75 * dirY;
	}

	gameLoop(currentTime) {
		// Calculate delta time for smooth movement regardless of framerate, normalized to ~60fps.
		// Limited, or the ball would jump after a long pause (e.g. the page was in the background).
		const timeScale = this.lastTime === null ? 0 : Math.min((currentTime - this.lastTime) / 16.666, 4);
		this.lastTime = currentTime;

		// The ball gets faster with every hit: in steps shorter than a paddle it can't jump over it
		const distance = Math.abs(this.ballVelocityX) * timeScale;
		const steps = Math.max(1, Math.ceil(distance / Math.max(this.options.paddleWidth, 1)));
		for (let i = 0; i < steps; i++) {
			this.update(timeScale / steps);
		}
		this.draw();

		this.animationFrameId = requestAnimationFrame(this.gameLoop);
	}

	update(timeScale) {
		// Move ball
		this.ballX += this.ballVelocityX * timeScale;
		this.ballY += this.ballVelocityY * timeScale;

		this._updateAIPosition(timeScale);
		this._handleWallCollisions();
		this._handlePaddleCollisions();
		this._handleScoring();
	}

	_updateAIPosition(timeScale) {
		// AI Logic: follow the ball
		const aiCenter = this.aiY + this.options.paddleHeight / 2;

		// Frame-rate independent exponential smoothing for AI tracking
		const interpolationFactor = 1 - Math.pow(1 - 0.1, timeScale);
		const targetAiY = this.ballY - this.options.paddleHeight / 2;
		this.aiY += (targetAiY - this.aiY) * interpolationFactor;

		// Apply constant speed limit to AI after exponential smoothing to make it beatable
		const maxMove = this.options.aiSpeed * timeScale;
		const actualMove = this.aiY - (aiCenter - this.options.paddleHeight / 2);

		if (Math.abs(actualMove) > maxMove) {
			this.aiY = aiCenter - this.options.paddleHeight / 2 + Math.sign(actualMove) * maxMove;
		}

		// Clamp AI paddle
		this.aiY = Math.max(0, Math.min(this.aiY, this.height - this.options.paddleHeight));
	}

	_handleWallCollisions() {
		// Top/Bottom wall collision
		if (this.ballY <= 0 || this.ballY >= this.height - this.options.ballSize) {
			this.ballVelocityY *= -1;
			// Keep ball in bounds
			this.ballY = this.ballY <= 0 ? 0 : this.height - this.options.ballSize;
		}
	}

	_handlePaddleCollisions() {
		// Paddle collision
		const hitPlayer =
			this.ballX <= this.options.paddlePadding + this.options.paddleWidth &&
			this.ballX >= this.options.paddlePadding &&
			this.ballY + this.options.ballSize >= this.playerY &&
			this.ballY <= this.playerY + this.options.paddleHeight;

		const hitAI =
			this.ballX + this.options.ballSize >= this.width - this.options.paddlePadding - this.options.paddleWidth &&
			this.ballX <= this.width - this.options.paddlePadding &&
			this.ballY + this.options.ballSize >= this.aiY &&
			this.ballY <= this.aiY + this.options.paddleHeight;

		if (hitPlayer || hitAI) {
			this.ballVelocityX *= -1;

			// Add some "english" (spin) based on where it hit the paddle
			const paddleY = hitPlayer ? this.playerY : this.aiY;
			const hitFactor =
				(this.ballY + this.options.ballSize / 2 - (paddleY + this.options.paddleHeight / 2)) / (this.options.paddleHeight / 2);

			this.ballVelocityY = hitFactor * this.options.ballSpeed;

			// Increase speed slightly
			this.ballVelocityX *= 1.05;

			// Keep ball out of paddle
			if (hitPlayer) {
				this.ballX = this.options.paddlePadding + this.options.paddleWidth;
			} else {
				this.ballX = this.width - this.options.paddlePadding - this.options.paddleWidth - this.options.ballSize;
			}
		}
	}

	_handleScoring() {
		// Scoring
		if (this.ballX < 0) {
			// AI Scored
			this.setState({ aiScore: this.state.aiScore + 1 });
			this.resetBall();
		} else if (this.ballX > this.width) {
			// Player Scored
			this.setState({ playerScore: this.state.playerScore + 1 });
			this.resetBall();
		}
	}

	draw() {
		if (!this.ctx) return;

		// Without a background in the stylesheet the colour is transparent, and the page shines through
		this.ctx.clearRect(0, 0, this.width, this.height);
		this.ctx.fillStyle = this.backgroundColor;
		this.ctx.fillRect(0, 0, this.width, this.height);

		// Draw center dashed line
		this.ctx.beginPath();
		this.ctx.setLineDash([10, 15]);
		this.ctx.moveTo(this.width / 2, 0);
		this.ctx.lineTo(this.width / 2, this.height);
		this.ctx.strokeStyle = this.color;
		this.ctx.globalAlpha = 0.15;
		this.ctx.lineWidth = 2;
		this.ctx.stroke();
		this.ctx.globalAlpha = 1;

		this.ctx.fillStyle = this.color;

		// Draw Player Paddle
		this.ctx.fillRect(this.options.paddlePadding, this.playerY, this.options.paddleWidth, this.options.paddleHeight);

		// Draw AI Paddle
		this.ctx.fillRect(
			this.width - this.options.paddlePadding - this.options.paddleWidth,
			this.aiY,
			this.options.paddleWidth,
			this.options.paddleHeight,
		);

		// Draw Ball
		this.ctx.beginPath();
		// Adjust x,y to draw from center for a circle
		this.ctx.arc(
			this.ballX + this.options.ballSize / 2,
			this.ballY + this.options.ballSize / 2,
			this.options.ballSize / 2,
			0,
			Math.PI * 2,
		);
		this.ctx.fill();
	}
}

gia.register(PongGame, { priority: -50 });
