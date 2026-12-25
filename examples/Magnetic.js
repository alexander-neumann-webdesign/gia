class Magnetic extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			strength: 0.6, // How much the element moves relative to the mouse (0.5 = 50%)
			textStrength: 0.075, // Move a child text element even further for a 3D parallax effect
			lerp: 0.1, // Smoothing interpolation when hovered (0.01 to 1)
			spring: 0.1, // Spring stiffness when snapping back (lower = looser spring)
			friction: 0.5, // Spring damping when snapping back (0 to 1, lower = more bounce)
		};

		this.ref = {
			element: null, // The actual physical button/element to move
			text: null, // Inner text for parallax (optional)
		};

		this.mouse = { x: 0, y: 0 };
		this.target = { x: 0, y: 0 };
		this.current = { x: 0, y: 0 };
		this.velocity = { x: 0, y: 0 };

		this.textTarget = { x: 0, y: 0 };
		this.textCurrent = { x: 0, y: 0 };
		this.textVelocity = { x: 0, y: 0 };

		this.boundingRect = { width: 0, height: 0, left: 0, top: 0 };

		this.isTicking = false;
		this.lastTime = 0;

		this.setState({
			isHovered: false,
		});
	}

	mount() {
		if (!this.ref.element) {
			console.warn(`Magnetic: No data-ref="element" found.`);
			return;
		}

		// Use pointer events for mouse and touch unification
		// We attach listeners to `this.element` (the wrapper) which acts as the stable bounding area.
		// If we attached to this.ref.element, the bounding rect would drift as the element moves!
		this.listen("pointerenter", this.handlePointerEnter);
		this.listen("pointermove", this.handlePointerMove);
		this.listen("pointerleave", this.handlePointerLeave);

		// Update bounds if the window resizes
		this.observeResize(this.element, this.updateBounds);
	}

	unmount() {
		this.isTicking = false;
		gia.clear(this.tickUpdate);
	}

	updateBounds() {
		// Since this.element is NEVER transformed, getting its rect is always accurate
		const rect = this.element.getBoundingClientRect();
		// We MUST use viewport-relative coordinates (rect.top/left and clientX/Y)
		// rather than document-relative (pageY). If we used pageY, position:fixed elements
		// (like sticky header buttons) would have their distance math explode when scrolled!
		this.boundingRect = {
			width: rect.width,
			height: rect.height,
			left: rect.left,
			top: rect.top,
		};
	}

	handlePointerEnter(e) {
		// Ignore on touch devices where "hovering" physics don't translate well
		if (e.pointerType === "touch") return;

		this.setState({ isHovered: true });
		this.updateBounds(); // Always get fresh bounds on enter

		if (!this.isTicking) {
			this.isTicking = true;
			this.lastTime = document.timeline.currentTime;
			gia.mutate(this.tickUpdate);
		}
	}

	handlePointerMove(e) {
		if (!this.state.isHovered) return;

		// Use clientX/Y to match the viewport-relative bounding rect cache
		this.mouse.x = e.clientX;
		this.mouse.y = e.clientY;

		const centerX = this.boundingRect.left + this.boundingRect.width / 2;
		const centerY = this.boundingRect.top + this.boundingRect.height / 2;

		const distX = this.mouse.x - centerX;
		const distY = this.mouse.y - centerY;

		this.target.x = distX * this.options.strength;
		this.target.y = distY * this.options.strength;

		if (this.ref.text) {
			this.textTarget.x = distX * this.options.textStrength;
			this.textTarget.y = distY * this.options.textStrength;
		}
	}

	handlePointerLeave(e) {
		this.setState({ isHovered: false });

		// Target returns to origin
		this.target.x = 0;
		this.target.y = 0;
		this.textTarget.x = 0;
		this.textTarget.y = 0;
	}

	tickUpdate() {
		// ⚡ BOLT OPTIMIZATION: Zero closure allocations in hot physics loop
		const { isHovered } = this.state;
		const { lerp } = this.options;

		// All options describe one frame of a 60Hz display. `frames` is how many of those have passed since the
		// last call (a sixth of one at 360Hz), so the element feels the same on every display.
		const time = document.timeline.currentTime;
		const frames = Math.max(0, time - this.lastTime) * 0.06;
		this.lastTime = time;

		if (isHovered) {
			const amount = 1 - Math.pow(1 - lerp, frames);
			this.follow(this.current, this.velocity, this.target, amount, frames);
			if (this.ref.text) this.follow(this.textCurrent, this.textVelocity, this.textTarget, amount, frames);
		} else {
			// Spring physics when snapping back
			this.prepareSpring(frames);
			this.springBack(this.current, this.velocity, this.target);
			if (this.ref.text) this.springBack(this.textCurrent, this.textVelocity, this.textTarget);
		}

		// Calculate total energy to know when to stop
		const dx = this.target.x - this.current.x;
		const dy = this.target.y - this.current.y;
		const energy = (dx * dx) + (dy * dy) + (this.velocity.x * this.velocity.x) + (this.velocity.y * this.velocity.y);

		this.renderPosition();

		// Check if we can stop ticking (not hovered and energy is near zero)
		if (!isHovered && energy < 0.05) {
			// Snap to exact 0 to clean up floating point errors
			this.current.x = 0;
			this.current.y = 0;
			this.velocity.x = 0;
			this.velocity.y = 0;

			if (this.ref.text) {
				this.textCurrent.x = 0;
				this.textCurrent.y = 0;
				this.textVelocity.x = 0;
				this.textVelocity.y = 0;
			}
			this.renderPosition();
			this.isTicking = false; // Stop RAF loop
		} else {
			gia.mutate(this.tickUpdate);
		}
	}

	follow(current, velocity, target, amount, frames) {
		const dx = (target.x - current.x) * amount;
		const dy = (target.y - current.y) * amount;
		current.x += dx;
		current.y += dy;

		// The spring inherits this momentum on leave
		if (frames > 0) {
			velocity.x = dx / frames;
			velocity.y = dy / frames;
		}
	}

	/**
	 * In one 60Hz frame the spring does `velocity = (velocity + distance * spring) * friction` and then
	 * `position += velocity`. This is a linear step, so any fraction of it can be calculated exactly (as a power
	 * of its matrix M): M^frames = a * M + b, where a and b follow from the eigenvalues of M.
	 */
	prepareSpring(frames) {
		const { spring, friction } = this.options;
		const half = (1 + friction - friction * spring) / 2;
		const disc = half * half - friction;

		if (Math.abs(disc) < 1e-6) {
			this.stepA = frames * Math.pow(half, frames - 1);
			this.stepB = (1 - frames) * Math.pow(half, frames);
		} else if (disc > 0) {
			const root = Math.sqrt(disc);
			const slow = Math.pow(half + root, frames);
			this.stepA = (slow - Math.pow(Math.max(0, half - root), frames)) / (2 * root);
			this.stepB = slow - this.stepA * (half + root);
		} else {
			// Loose springs swing past the target
			const radius = Math.sqrt(friction);
			const angle = Math.acos(half / radius);
			const scale = Math.pow(radius, frames);
			this.stepA = (scale * Math.sin(frames * angle)) / (radius * Math.sin(angle));
			this.stepB = scale * Math.cos(frames * angle) - this.stepA * half;
		}
	}

	springBack(current, velocity, target) {
		const { spring, friction } = this.options;
		const { stepA: a, stepB: b } = this;

		const distX = current.x - target.x;
		const nextX = (velocity.x - distX * spring) * friction;
		current.x = target.x + a * (distX + nextX) + b * distX;
		velocity.x = a * nextX + b * velocity.x;

		const distY = current.y - target.y;
		const nextY = (velocity.y - distY * spring) * friction;
		current.y = target.y + a * (distY + nextY) + b * distY;
		velocity.y = a * nextY + b * velocity.y;
	}

	renderPosition() {
		if (!this.ref.element) return;

		// Bitwise truncation is vastly faster than Math.round and works perfectly for physics
		const roundedX = (this.current.x * 1000 | 0) / 1000;
		const roundedY = (this.current.y * 1000 | 0) / 1000;
		
		// String concatenation is faster than template literals
		const transformStr = 'translate3d(' + roundedX + 'px, ' + roundedY + 'px, 0)';

		// String caching to prevent DOM writes if the transform hasn't changed
		if (this._lastTransform !== transformStr) {
			this.ref.element.style.transform = transformStr;
			this._lastTransform = transformStr;
		}

		if (this.ref.text) {
			const roundedTextX = (this.textCurrent.x * 1000 | 0) / 1000;
			const roundedTextY = (this.textCurrent.y * 1000 | 0) / 1000;
			const textTransformStr = 'translate3d(' + roundedTextX + 'px, ' + roundedTextY + 'px, 0)';

			if (this._lastTextTransform !== textTransformStr) {
				this.ref.text.style.transform = textTransformStr;
				this._lastTextTransform = textTransformStr;
			}
		}
	}
}

gia.register(Magnetic);

/*
========================================
EXPECTED HTML
========================================

<!-- Basic Usage -->
<div class="magnetic-wrap" data-component="Magnetic">
  <button data-ref="element" class="magnetic-element">Hover Me!</button>
</div>

<!-- Advanced Parallax Usage -->
<div class="magnetic-wrap" data-component="Magnetic" data-options='{"strength": 0.6, "textStrength": 0.25}'>
  <button data-ref="element" class="magnetic-element">
	<span data-ref="text" class="magnetic-text">Parallax Hover</span>
  </button>
</div>

========================================
SUGGESTED SCSS
========================================

// The wrapper must define the hit-area. Making it inline-block ensures
// it hugs the button perfectly, but you can also add padding to it to
// increase the magnetic "reach" radius.
.magnetic-wrap {
  display: inline-block;
  padding: 1rem; // Optional: increases hover trigger area
  cursor: pointer;

  .magnetic-element {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 1rem 2rem;
    border-radius: 9999px;
    background: #000;
    color: #fff;
    will-change: transform;
	
    // Remove transition so JS controls it natively via lerp
    transition: background-color 0.3s ease; 
  }

  .magnetic-text {
    display: inline-block;
    will-change: transform;
    pointer-events: none; // Prevent text from interfering with hover
  }
}
*/
