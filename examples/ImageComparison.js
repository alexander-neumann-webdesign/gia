class ImageComparison extends gia.Component {
    constructor(element) {
        super(element);

        this.ref = {
            slider: null
        };

        this.ticking = false;
        this.isDragging = false;
        this.transitionTimeout = null;

        this.dragStartX = null;
    }

    mount() {
        if (this.ref.slider) {
            this.listen(this.ref.slider, 'input', this.handleInput);
            this.listen(this.ref.slider, 'pointerdown', this.handlePointerDown);
            this.listen(this.ref.slider, 'pointerup', this.handlePointerUp);
            this.listen(this.ref.slider, 'pointercancel', this.handlePointerUp);
            this.listen(this.ref.slider, 'pointermove', this.handlePointerMove);

            if (!this.ref.slider.hasAttribute('aria-label') && !this.ref.slider.hasAttribute('aria-labelledby')) {
                this.ref.slider.setAttribute('aria-label', 'Image comparison slider');
            }

            // Set initial state
            this.updateExposure();
        }
    }

    unmount() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
        }
        if (this.transitionTimeout) {
            clearTimeout(this.transitionTimeout);
        }
    }

    handlePointerDown(e) {
        if (this.ref.slider) {
            this.dragStartX = e.clientX;
            
            this.measure(() => {
                const currentValStr = this.element.style.getPropertyValue('--exposure');
                const currentVal = currentValStr ? parseFloat(currentValStr) : 50;
                const rect = this.ref.slider.getBoundingClientRect();
                const clickPct = ((e.clientX - rect.left) / rect.width) * 100;
                const isCurrentlyTransitioning = this.element.classList.contains('image-comparison--transitioning');

                if (Math.abs(clickPct - currentVal) > 3 || isCurrentlyTransitioning) {
                    this.mutate(() => {
                        this.element.classList.add('image-comparison--transitioning');
                        if (this.transitionTimeout) {
                            clearTimeout(this.transitionTimeout);
                        }
                        this.transitionTimeout = setTimeout(() => {
                            this.element.classList.remove('image-comparison--transitioning');
                        }, 150);
                    });
                }
            });
        }
        this.isDragging = true;
    }

    handlePointerUp() {
        this.isDragging = false;
        this.dragStartX = null;
    }

    handlePointerMove(e) {
        if (this.isDragging) {
            if (this.dragStartX !== null && Math.abs(e.clientX - this.dragStartX) > 2) {
                this.element.classList.remove('image-comparison--transitioning');
                if (this.transitionTimeout) {
                    clearTimeout(this.transitionTimeout);
                }
            }
        }
    }

    handleInput() {
        if (!this.ticking) {
            this.rafId = requestAnimationFrame(() => {
                this.updateExposure();
                this.ticking = false;
            });
            this.ticking = true;
        }
    }

    updateExposure() {
        if (this.ref.slider) {
            const val = this.ref.slider.value;
            this.element.style.setProperty('--exposure', `${val}%`);
        }
    }
}
gia.register(ImageComparison);
