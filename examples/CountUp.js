class CountUp extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			start: 0,
			end: null, // parsed from element text if not provided
			duration: 2000, // milliseconds
			decimals: 0,
			separator: ",",
			decimal: ".",
			prefix: "",
			suffix: "",
			easing: true,
			useGrouping: true,
			threshold: 0.1,
			startOnMount: false, // bypass intersection observer
			rolling: false, // Roll the digits with NumberFlow instead of counting
		};

		this.setState({
			isInview: false,
			isFinished: false,
		});

		// Respect prefers-reduced-motion: the final number is there from the start
		this.prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		this.startTime = null;
		this.isTicking = false;
		this.textNode = null;
		this.lastRendered = "";
		this.flow = null; // The <number-flow> element, with the option `rolling`

		// If end value is strictly defined in options, respect it
		if (this.options.end === null) this.parseElementText();
		else this.options.end = Number(this.options.end);

		// Set initial layout value immediately to prevent FOUC (Flash of Unstyled Content)
		this.currentValue = this.prefersReducedMotion ? this.options.end : this.options.start;
		this.renderValue(this.currentValue);
	}

	parseElementText() {
		const text = this.element.textContent.trim();

		// Match numbers with possible separators/decimals, and prefixes/suffixes
		// e.g. "$1,234.56+" -> Prefix: "$", Number: "1,234.56", Suffix: "+"
		const match = text.match(/^([^\d-]*)(-?[\d.,](?:[\d.,'’\s]*\d)?)(\D*)$/);

		if (match) {
			if (!this.options.prefix && match[1]) this.options.prefix = match[1];
			if (!this.options.suffix && match[3]) this.options.suffix = match[3];

			const number = this.parseNumber(match[2]);
			this.options.decimals = Math.max(this.options.decimals, number.decimals);
			this.options.end = number.value;
		} else {
			this.options.end = parseFloat(text) || 100;
		}
	}

	/** Reads "1,234.56", or the same number written with the `separator` and `decimal` options ("1.234,56"). */
	parseNumber(text) {
		const read = (separator, decimal) => {
			const digits = text.split(separator).join("").replace(decimal, ".");
			const point = digits.indexOf(".");
			return { value: parseFloat(digits), decimals: point > -1 ? digits.length - point - 1 : 0 };
		};

		if (!/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) {
			const number = read(this.options.separator, this.options.decimal);
			// Only if these characters really are what they are in the options
			if ([true, false].some((useGrouping) => this.formatNumber(number.value, number.decimals, useGrouping) === text)) {
				return number;
			}
		}
		return read(",", ".");
	}

	async require() {
		// A bundler may have brought the element along
		if (!this.options.rolling || this.prefersReducedMotion || customElements.get("number-flow")) return;
		await this.loadScript("number-flow-js").catch((error) => {
			console.error("CountUp: Failed to load NumberFlow. The number counts instead.", error);
		});
	}

	mount() {
		if (this.options.rolling && !this.prefersReducedMotion && customElements.get("number-flow")) this.setupRolling();

		if (this.options.startOnMount) {
			this.setState({ isInview: true });
			this.startAnimation();
		} else {
			this.observeIntersection(this.element, this.handleIntersect, {
				threshold: this.options.threshold,
				rootMargin: "0px",
			});
		}
	}

	/** Replaces the text with the element of NumberFlow, which shows the same number. */
	setupRolling() {
		const locales = this.findLocale();
		if (!locales) {
			console.warn("CountUp: NumberFlow has no format with this separator and decimal. The number counts instead.");
			return;
		}

		const { start, prefix, suffix, decimals, duration, easing } = this.options;
		// element.animate() doesn't know custom properties
		const easeOut = getComputedStyle(this.element).getPropertyValue("--ease-out").trim() || "ease-out";

		this.flow = document.createElement("number-flow");
		this.flow.locales = locales;
		this.flow.format = { useGrouping: this.hasGrouping(), minimumFractionDigits: decimals, maximumFractionDigits: decimals };
		this.flow.numberPrefix = prefix;
		this.flow.numberSuffix = suffix;
		this.flow.transformTiming = { duration, easing: easing ? easeOut : "linear" };
		this.flow.update(start);

		this.element.replaceChildren(this.flow);
		this.textNode = null;
		this.lastRendered = "";
	}

	hasGrouping() {
		return this.options.useGrouping && this.options.separator !== "";
	}

	/** NumberFlow takes a language, not the characters: the first one that writes numbers like the options do. */
	findLocale() {
		// There are several spaces and apostrophes, which look the same
		const simplify = (text) => text.replace(/\s/g, " ").replace(/’/g, "'");
		const useGrouping = this.hasGrouping();
		const expected = simplify(this.formatNumber(1234567.5, 1, useGrouping));
		return ["en", "de", "fr", "de-CH"].find((locale) => simplify(new Intl.NumberFormat(locale, { useGrouping }).format(1234567.5)) === expected);
	}

	handleIntersect(entries) {
		// ⚡ BOLT OPTIMIZATION: Avoid Array.forEach closure allocations
		for (let i = 0; i < entries.length; i++) {
			if (entries[i].isIntersecting) {
				if (!this.state.isInview && !this.state.isFinished) {
					this.setState({ isInview: true });
					this.startAnimation();
				}
				// Clean up the observer immediately since this is a one-shot animation
				this.unobserveIntersection(this.element, this.handleIntersect);
			}
		}
	}

	startAnimation() {
		if (this.prefersReducedMotion) {
			this.setState({ isFinished: true });
			return;
		}

		if (this.flow) {
			this.flow.update(this.options.end);
			// Without an animation, e.g. in a tab in the background, there is no event either
			if (this.flow.computedAnimated) this.listen(this.flow, "animationsfinish", this.finish, { once: true });
			else this.finish();
			return;
		}

		this.startTime = document.timeline.currentTime;
		if (!this.isTicking) {
			this.isTicking = true;
			gia.mutate(this.tickUpdate);
		}
	}

	finish() {
		this.isTicking = false;
		this.setState({ isFinished: true });
	}

	easeOutExpo(t) {
		return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
	}

	tickUpdate() {
		// The time of this frame. Normalize progress from 0 to 1
		let progress = (document.timeline.currentTime - this.startTime) / this.options.duration;
		if (!(progress < 1)) progress = 1;

		const easedProgress = this.options.easing ? this.easeOutExpo(progress) : progress;

		this.currentValue = this.options.start + (this.options.end - this.options.start) * easedProgress;

		this.renderValue(this.currentValue);

		if (progress < 1) {
			gia.mutate(this.tickUpdate);
		} else {
			this.finish();
		}
	}

	formatNumber(value, decimals, useGrouping) {
		const parts = value.toFixed(decimals).split(".");
		// Fast regex for grouping the thousands
		if (useGrouping) parts[0] = parts[0].replace(/\B(?=(\d{3})+$)/g, this.options.separator);
		return parts.join(this.options.decimal);
	}

	renderValue(value) {
		const { prefix, suffix, decimals, useGrouping } = this.options;
		const finalString = prefix + this.formatNumber(value, decimals, useGrouping) + suffix;

		// ⚡ BOLT OPTIMIZATION: Only update DOM if text actually changed to prevent thrashing
		if (this.lastRendered === finalString) return;
		this.lastRendered = finalString;

		// Changing the text of the same node is cheaper than replacing the node in every frame
		if (this.textNode) {
			this.textNode.data = finalString;
		} else {
			this.element.textContent = finalString;
			this.textNode = this.element.firstChild;
		}
	}

	unmount() {
		this.isTicking = false;
		gia.clear(this.tickUpdate);
		// The next instance on this element reads the number from the text
		this.renderValue(this.options.end);
	}
}

gia.register(CountUp);
