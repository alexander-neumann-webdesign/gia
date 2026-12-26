class TooltipNative extends gia.Component {
	constructor(element) {
		super(element);
		// Unique anchor ID for this trigger
		this.anchorId = `tooltip-trigger-${Math.random().toString(36).substr(2, 9)}`;
	}

	mount() {
		this.text = this.element.getAttribute("data-tooltip");
		this.position = this.element.getAttribute("data-position") || "top";
		// Default to individual tooltip unless a group is specified
		this.group = this.element.getAttribute("data-tooltip-group") || this.anchorId;

		if (!this.text) {
			console.warn("TooltipNative: No data-tooltip attribute found on element.");
			return;
		}

		// Initialize the Map for managing multiple singleton groups
		if (!TooltipNative.groups) {
			TooltipNative.groups = new Map();

			// WCAG 1.4.13: Dismissible via Escape key
			window.addEventListener("keydown", (e) => {
				if (e.key === "Escape" || e.key === "Esc") {
					TooltipNative.groups.forEach((groupData, groupKey) => {
						if (groupData.isOpen) TooltipNative.hideGroup(groupKey);
					});
				}
			});
		}

		// Get or create the singleton popover for this group
		if (!TooltipNative.groups.has(this.group)) {
			const popup = document.createElement("div");
			popup.id = `gia-tooltip-native-${this.group}`;

			// We use 'manual' popover to tightly control showing/hiding on hover/focus
			popup.popover = "manual";
			popup.className = "gia-tooltip-native-popover";
			popup.style.boxSizing = "border-box"; // The morph sets the outer size

			// Create a dedicated content container to manage crossfading text nodes
			const contentContainer = document.createElement("div");
			contentContainer.className = "gia-tooltip-native-content";
			contentContainer.style.position = "relative";
			popup.appendChild(contentContainer);

			const arrow = document.createElement("div");
			arrow.className = "gia-tooltip-native-arrow";
			popup.appendChild(arrow);

			if (!TooltipNative.supportsPopover()) {
				// A fixed element instead of one in the top layer
				popup.style.position = "fixed";
				popup.style.zIndex = "9999";
				popup.style.display = "none";
			}

			document.body.appendChild(popup);

			const groupData = {
				popup,
				contentContainer,
				arrow,
				isOpen: false,
				activeTrigger: null,
				hideTimeout: null,
				triggerCount: 0,
			};

			// WCAG 1.4.13: Hoverable - keep open when moving mouse over the tooltip itself
			const groupKey = this.group;
			popup.addEventListener("mouseenter", () => clearTimeout(groupData.hideTimeout));
			popup.addEventListener("mouseleave", () => TooltipNative.scheduleHide(groupKey));

			TooltipNative.groups.set(this.group, groupData);
		}

		this.groupData = TooltipNative.groups.get(this.group);
		this.groupData.triggerCount++;

		this.anchorName = `--${this.anchorId}`;
		this.element.style.anchorName = this.anchorName;
		// Without anchor positioning the tooltip can't follow the element
		if (!TooltipNative.supportsAnchors()) this.listen(window, "scroll", this.handleScroll, { capture: true, passive: true });

		// Accessibility: associate the trigger with the tooltip content
		this.element.setAttribute("aria-describedby", this.groupData.popup.id);

		// Bind interaction events
		this.listen("mouseenter", this.handleShow);
		this.listen("focus", this.handleShow);
		this.listen("mouseleave", this.handleHide);
		this.listen("blur", this.handleHide);
	}

	unmount() {
		if (!this.groupData) return;
		if (this.groupData.activeTrigger === this) TooltipNative.hideGroup(this.group);

		// The popover is shared by the group, so it goes with the last trigger
		if (--this.groupData.triggerCount === 0) {
			clearTimeout(this.groupData.hideTimeout);
			this.groupData.popup.remove();
			TooltipNative.groups.delete(this.group);
		}
	}

	/** Browsers without them get the same with the code in here, there is nothing to load. */
	static supportsPopover() {
		return "popover" in HTMLElement.prototype;
	}

	static supportsAnchors() {
		return "anchorName" in document.documentElement.style;
	}

	handleScroll() {
		if (this.groupData.activeTrigger === this) TooltipNative.hideGroup(this.group);
	}

	/** The value of `inset` (top, right…) that puts this edge of the tooltip at one side of the element. */
	getAnchor(inset, side) {
		if (TooltipNative.supportsAnchors()) return `anchor(${side})`;

		const rect = this.element.getBoundingClientRect();
		const { clientWidth, clientHeight } = document.documentElement;
		const isHorizontal = inset === "left" || inset === "right";
		const center = isHorizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
		const position = side === "center" ? center : rect[side];
		if (inset === "right") return `${clientWidth - position}px`;
		if (inset === "bottom") return `${clientHeight - position}px`;
		return `${position}px`;
	}

	/** The preferred position. Without anchor positioning the opposite one if there is more room, like position-try in the CSS. */
	getPosition(popup) {
		if (TooltipNative.supportsAnchors()) return this.position;

		const rect = this.element.getBoundingClientRect();
		const { clientWidth, clientHeight } = document.documentElement;
		const room = { top: rect.top, bottom: clientHeight - rect.bottom, left: rect.left, right: clientWidth - rect.right };
		const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" }[this.position];
		const needed = (this.position === "top" || this.position === "bottom" ? popup.offsetHeight : popup.offsetWidth) + 8;
		return room[this.position] < needed && room[opposite] > room[this.position] ? opposite : this.position;
	}

	applyPositionStyles(popup) {
		// Read before anything is written
		const position = this.getPosition(popup);
		const insets = {
			top: { bottom: "top", left: "center" },
			bottom: { top: "bottom", left: "center" },
			left: { top: "center", right: "left" },
			right: { top: "center", left: "right" },
		}[position];
		const values = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
		for (const inset in insets) values[inset] = this.getAnchor(inset, insets[inset]);

		// Re-anchor the singleton popover to the newly hovered trigger
		popup.style.positionAnchor = this.anchorName;

		const isVertical = position === "top" || position === "bottom";
		const spacing = "8px"; // For the arrow
		Object.assign(popup.style, values, {
			transform: isVertical ? "translate(-50%, 0)" : "translate(0, -50%)",
			marginTop: position === "bottom" ? spacing : "0",
			marginBottom: position === "top" ? spacing : "0",
			marginLeft: position === "right" ? spacing : "0",
			marginRight: position === "left" ? spacing : "0",
		});

		// Apply the dynamic position-try attribute so CSS knows which fallback to use
		popup.setAttribute("data-position", position);
	}

	handleShow() {
		clearTimeout(this.groupData.hideTimeout);

		if (this.groupData.activeTrigger === this && this.groupData.isOpen) return;

		const previousTrigger = this.groupData.activeTrigger;
		this.groupData.activeTrigger = this;

		const { popup, contentContainer } = this.groupData;

		if (this.groupData.isOpen) {
			// Determine direction based on trigger positions
			let slideDir = 1; // 1 = moving right, -1 = moving left
			if (previousTrigger?.element) {
				const oldRect = previousTrigger.element.getBoundingClientRect();
				const newRect = this.element.getBoundingClientRect();
				if (newRect.left > oldRect.left) {
					slideDir = 1;
				} else if (newRect.left < oldRect.left) {
					slideDir = -1;
				} else if (newRect.top > oldRect.top) {
					slideDir = 1; // Fallback to Y axis ordering if perfectly vertically stacked
				} else {
					slideDir = -1;
				}
			}
			
			const enterX = 10 * slideDir;
			const exitX = -10 * slideDir;

			// FLIP animation to morph width and height smoothly. All of it happens in one go: split over
			// several frames, the popover would be painted once at its new size before it starts to grow.
			const oldWidth = popup.offsetWidth;
			const oldHeight = popup.offsetHeight;

			// Temporarily remove transitions to snap to intrinsic size for measurement
			popup.style.transition = "none";

			// Crossfade text logic
			const oldSpan = contentContainer.lastElementChild;
			const newSpan = this.createTextElement();

			// Start new text off-screen horizontally
			newSpan.style.opacity = "0";
			newSpan.style.transform = `translateX(${enterX}px)`;

			if (oldSpan) {
				oldSpan.style.position = "absolute";
				oldSpan.style.left = "0";
				oldSpan.style.top = "0";

				// Clean up the old span after the fade completes
				setTimeout(() => oldSpan.remove(), 400);
			}
			contentContainer.appendChild(newSpan);

			popup.style.width = "auto";
			popup.style.height = "auto";
			// We do NOT apply position styles yet, so they don't snap while transitions are disabled!
			const newWidth = popup.offsetWidth;
			const newHeight = popup.offsetHeight;

			// Invert: Revert to old dimensions instantly
			popup.style.width = `${oldWidth}px`;
			popup.style.height = `${oldHeight}px`;

			// Force layout recalculation
			popup.clientWidth;

			// Play: Restore transitions and animate to new dimensions
			popup.style.transition = "";
			popup.style.width = `${newWidth}px`;
			popup.style.height = `${newHeight}px`;

			// Trigger animation for the new text sliding up into view
			newSpan.style.opacity = "1";
			newSpan.style.transform = "translateX(0)";

			// Trigger animation for old text sliding up out of view
			if (oldSpan) {
				oldSpan.style.opacity = "0";
				oldSpan.style.transform = `translateX(${exitX}px)`;
			}

			// Now that transitions are restored, apply the new position styles to morph the inset
			this.applyPositionStyles(popup);
		} else {
			// Initial opening
			contentContainer.replaceChildren(this.createTextElement());

			popup.style.width = "auto";
			popup.style.height = "auto";

			// ⚡ BOLT OPTIMIZATION: Force layout recalculation before showing to ensure
			// @starting-style CSS animations execute correctly on the very first render.
			// Without a transition, which would let it glide in from where it was the last time.
			popup.style.transition = "none";
			popup.style.display = "block";
			this.applyPositionStyles(popup);
			popup.clientWidth;
			popup.style.transition = "";

			if (TooltipNative.supportsPopover()) {
				popup.style.display = "";
				popup.showPopover();
			} else {
				popup.classList.add(":popover-open");
			}
			this.groupData.isOpen = true;
		}
	}

	createTextElement() {
		const span = document.createElement("span");
		span.textContent = this.text;
		span.style.display = "block";
		span.style.whiteSpace = "nowrap";
		span.style.transition = "opacity 0.3s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
		span.style.opacity = "1";
		span.style.transform = "translateX(0)";
		return span;
	}

	handleHide() {
		TooltipNative.scheduleHide(this.group);
	}

	/** Hides the tooltip after a tiny delay, to allow moving the mouse from trigger to tooltip or between triggers. */
	static scheduleHide(groupKey) {
		const groupData = TooltipNative.groups.get(groupKey);
		if (!groupData) return;

		// Two events can come one after the other (blur and mouseleave): only one timer may run
		clearTimeout(groupData.hideTimeout);
		groupData.hideTimeout = setTimeout(() => TooltipNative.hideGroup(groupKey), 100);
	}

	static hideGroup(groupKey) {
		const groupData = TooltipNative.groups.get(groupKey);
		if (!groupData || !groupData.isOpen) return;

		clearTimeout(groupData.hideTimeout);
		groupData.isOpen = false;
		groupData.activeTrigger = null;

		// Not scheduled: it could be shown again before
		if (TooltipNative.supportsPopover()) {
			groupData.popup.hidePopover();
		} else {
			groupData.popup.classList.remove(":popover-open");
			groupData.popup.style.display = "none";
		}
	}
}

gia.register(TooltipNative, { priority: -75 });
