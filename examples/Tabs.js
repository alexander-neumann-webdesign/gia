class Tabs extends gia.Component {
	constructor(element) {
		super(element);

		this._id = Math.random().toString(36).substring(2, 9);

		this.ref = {
			tabList: null, // [role="tablist"] could be mapped to this, or explicitly marked
			tab: [],       // [role="tab"]
			panel: []      // [role="tabpanel"]
		};

		this.setState({
			activeTabIndex: -1
		});

	}

	mount() {
		// If refs aren't mapped via data-ref attributes in the DOM,
		// we fallback to querying them manually to support native ARIA markup smoothly.
		if (!this.ref.tabList) {
			this.ref.tabList = this.element.querySelector('[role="tablist"]');
		}
		if (this.ref.tab.length === 0) {
			this.ref.tab = this.element.querySelectorAll('[role="tab"]');
		}
		if (this.ref.panel.length === 0) {
			this.ref.panel = this.element.querySelectorAll('[role="tabpanel"]');
		}

		if (!this.ref.tabList || this.ref.tab.length === 0 || this.ref.panel.length === 0) {
			console.warn("Tabs component is missing required ARIA roles or data-refs.");
			return;
		}

		// Initialize state based on DOM and URL hash.
		let initialIndex = 0;
		let foundHashMatch = false;

		// ⚡ BOLT OPTIMIZATION: Avoid Array.forEach closure allocations
		for (let index = 0; index < this.ref.tab.length; index++) {
			const tab = this.ref.tab[index];

			// this.listen() removes the listeners on destroy, so the inline handlers need no bookkeeping
			this.listen(tab, 'click', (e) => this.handleClick(e, index));
			this.listen(tab, 'keydown', (e) => this.handleKeydown(e, index));

			// Check if URL hash matches the tab's ID or its controlled panel's ID
			if (this._isHash(tab.id) || this._isHash(tab.getAttribute('aria-controls'))) {
				initialIndex = index;
				foundHashMatch = true;
			} else if (!foundHashMatch && tab.getAttribute('aria-selected') === 'true') {
				initialIndex = index;
			}
		}

		if (this.ref.tab.length > 0) {
			this.setState({ activeTabIndex: initialIndex });

			if (foundHashMatch) {
				setTimeout(() => {
					const { matches: prefersReducedMotion } = window.matchMedia('(prefers-reduced-motion: reduce)');
					this.element?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' }); // Unless it is destroyed by then
				}, 100);
			}
		}

		// The layout is up to date inside a ResizeObserver callback, so the indicator moves in the same frame.
		// The tabs also change their size without the list, for example when a web font has loaded.
		this.observeResize(this.ref.tabList, this.updateIndicator);
		for (let index = 0; index < this.ref.tab.length; index++) {
			this.observeResize(this.ref.tab[index], this.updateIndicator);
		}
	}

	/** Whether the URL points to this ID. Browsers encode the hash ('#h%C3%A4ufig'), but not the ID ('häufig'). */
	_isHash(id) {
		const hash = window.location.hash.slice(1);
		if (!id || !hash) return false;
		if (hash === id) return true;
		try {
			return decodeURIComponent(hash) === id;
		} catch (err) {
			return false; // Broken encoding, e.g. '#100%'
		}
	}

	handleClick(event, index) {
		this.setState({ activeTabIndex: index });
		this.setFocus(index);
	}

	handleKeydown(event, currentIndex) {
		let newIndex = currentIndex;

		// Determine tab orientation
		const isVertical = this.ref.tabList.getAttribute('aria-orientation') === 'vertical';

		const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';
		const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
		const tabCount = this.ref.tab.length;

		switch (event.key) {
			case nextKey:
				event.preventDefault();
				newIndex = (currentIndex + 1) % tabCount;
				break;
			case prevKey:
				event.preventDefault();
				newIndex = (currentIndex - 1 + tabCount) % tabCount;
				break;
			case 'Home':
				event.preventDefault();
				newIndex = 0;
				break;
			case 'End':
				event.preventDefault();
				newIndex = tabCount - 1;
				break;
			case 'Enter':
			case ' ':
				event.preventDefault();
				if (this.state.activeTabIndex !== currentIndex) {
					this.setState({ activeTabIndex: currentIndex });
				}
				return;
		}

		if (newIndex !== currentIndex) {
			this.setState({ activeTabIndex: newIndex });
			this.setFocus(newIndex);
		}
	}

	setFocus(index) {
		const tab = this.ref.tab[index];
		if (tab) {
			// requestAnimationFrame ensures focus happens after stateChange finishes updating DOM
			requestAnimationFrame(() => {
				tab.focus();
			});
		}
	}

	updateIndicator() {
		const activeTab = this.ref.tab[this.state.activeTabIndex];
		if (!activeTab) return;

		const left = activeTab.offsetLeft;
		const width = activeTab.offsetWidth;
		if (this._indicatorLeft === left && this._indicatorWidth === width) return;
		this._indicatorLeft = left;
		this._indicatorWidth = width;

		this.ref.tabList.style.setProperty('--indicator-left', `${left}px`);
		this.ref.tabList.style.setProperty('--indicator-width', `${width}px`);
	}

	/** The panel that a tab controls: the one in its aria-controls, otherwise the one at the same position. */
	getPanel(index) {
		const controlsId = this.ref.tab[index].getAttribute('aria-controls');
		if (controlsId) {
			for (let i = 0; i < this.ref.panel.length; i++) {
				if (this.ref.panel[i].id === controlsId) return this.ref.panel[i];
			}
		}
		return this.ref.panel[index];
	}

	_selectTab(activeIndex) {
		// ⚡ BOLT OPTIMIZATION: Avoid Array.forEach closure allocations
		for (let index = 0; index < this.ref.tab.length; index++) {
			const tab = this.ref.tab[index];
			const isSelected = index === activeIndex;
			tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
			tab.setAttribute('tabindex', isSelected ? '0' : '-1');
		}
	}

	/** Shows a panel without animation. */
	_showPanel(activePanel) {
		for (let index = 0; index < this.ref.panel.length; index++) {
			this.ref.panel[index].hidden = this.ref.panel[index] !== activePanel;
		}
	}

	/** Panels that leave must not take part in the layout. */
	_setLeaving({ style }, isLeaving) {
		style.position = isLeaving ? 'absolute' : '';
		style.top = isLeaving ? '0' : '';
		style.left = isLeaving ? '0' : '';
		style.width = isLeaving ? '100%' : '';
	}

	/** Runs in the frame of the click: first everything is read, then the final layout is applied and animated to. */
	_animateTransition(panelsContainer, newIndex, direction) {
		const newPanel = this.getPanel(newIndex);
		const startHeight = panelsContainer.offsetHeight;

		// Panels that are visible start where they are, also in the middle of a transition
		const starts = new Map();
		for (let index = 0; index < this.ref.panel.length; index++) {
			const panel = this.ref.panel[index];
			if (panel.hidden) continue;
			const { opacity, transform } = getComputedStyle(panel);
			starts.set(panel, { opacity, transform });
		}

		this._cancelAnimations();
		this._selectTab(newIndex);

		for (let index = 0; index < this.ref.panel.length; index++) {
			this._setLeaving(this.ref.panel[index], this.ref.panel[index] !== newPanel);
		}
		newPanel.hidden = false;
		panelsContainer.style.position = 'relative';

		// Synchronous read (forces 1 layout recalculation, but perfectly prevents the 1-frame page jump)
		const endHeight = panelsContainer.offsetHeight;
		this.updateIndicator();

		panelsContainer.style.overflow = 'hidden';

		const animations = (this._animations = []);

		if (startHeight !== endHeight) {
			animations.push(panelsContainer.animate(
				[ { height: `${startHeight}px` }, { height: `${endHeight}px` } ],
				{ duration: 300, easing: 'ease', fill: 'forwards' }
			));
		}

		starts.forEach((start, panel) => {
			if (panel === newPanel) return;
			animations.push(panel.animate(
				[ start, { opacity: 0, transform: `translateX(${direction * -20}px)` } ],
				{ duration: 250, easing: 'ease', fill: 'forwards' }
			));
		});

		animations.push(newPanel.animate(
			[
				starts.get(newPanel) || { opacity: 0, transform: `translateX(${direction * 20}px)` },
				{ opacity: 1, transform: 'translateX(0px)' }
			],
			{ duration: 300, easing: 'ease', fill: 'forwards' }
		));

		Promise.all(animations.map((animation) => animation.finished)).then(() => {
			if (this._animations === animations) this._endTransition(newPanel);
		}, () => {}); // Rejected when they are cancelled
	}

	_cancelAnimations() {
		if (!this._animations) return;
		for (let i = 0; i < this._animations.length; i++) this._animations[i].cancel();
		this._animations = null;
	}

	_endTransition(activePanel) {
		this._cancelAnimations();
		// The hidden panels stay out of the layout, even if the CSS delays their `display: none`
		this._showPanel(activePanel);

		const { style } = this.ref.panel[0].parentElement;
		style.overflow = '';
		style.position = '';
		this.element.removeAttribute('data-direction');
	}

	unmount() {
		if (this._animations) this._endTransition(this.getPanel(this.state.activeTabIndex));

		for (let index = 0; index < this.ref.panel.length; index++) {
			this._setLeaving(this.ref.panel[index], false);
		}
	}

	stateChange(stateChanges) {
		if ('activeTabIndex' in stateChanges) {
			const activeIndex = stateChanges.activeTabIndex;
			const oldIndex = this._currentActiveIndex;

			if (activeIndex === oldIndex || !this.ref.tab[activeIndex]) return;
			this._currentActiveIndex = activeIndex;

			const panelsContainer = this.ref.panel[0]?.parentElement;
			const canAnimate = oldIndex !== undefined && panelsContainer?.animate && this.getPanel(activeIndex);

			if (canAnimate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				const direction = activeIndex > oldIndex ? 1 : -1;
				this.element.setAttribute('data-direction', direction > 0 ? 'forward' : 'backward');
				this._animateTransition(panelsContainer, activeIndex, direction);
			} else {
				if (this._animations) this._endTransition(this.getPanel(activeIndex));
				this._selectTab(activeIndex);
				this._showPanel(this.getPanel(activeIndex));
				// Initially the observer calls it, when the layout is up to date
				if (oldIndex !== undefined) this.updateIndicator();
			}
		}
	}
}

gia.register(Tabs);

/*
========================================
EXPECTED HTML
========================================

<div data-component="Tabs">
  <div role="tablist" aria-orientation="horizontal" aria-label="Sample Tabs">
    <button role="tab" aria-selected="true" aria-controls="panel-1" id="tab-1">Tab 1</button>
    <button role="tab" aria-selected="false" aria-controls="panel-2" id="tab-2" tabindex="-1">Tab 2</button>
  </div>
  <div class="tab-panels">
    <div role="tabpanel" id="panel-1" aria-labelledby="tab-1">
      <p>Panel 1 content</p>
    </div>
    <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden>
      <p>Panel 2 content</p>
    </div>
  </div>
</div>

========================================
SUGGESTED SCSS
========================================

div[data-component="Tabs"] {
  .tab-panels {
    display: grid;
    grid-template-columns: 1fr;

    > * {
      grid-row-start: 1;
      grid-column-start: 1;
    }
  }

  [role="tab"] {
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: border-color 0.3s ease, color 0.3s ease;

    &[aria-selected="true"] {
      border-color: currentColor;
      font-weight: bold;
    }
  }

  // The panels are animated by the component, so they need no transition
  [role="tabpanel"][hidden] {
    display: none;
  }
}
*/
