class ThemeToggle extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			storageKey: "site-theme",
			lightThemeName: "light",
			darkThemeName: "dark",
			themeAttribute: "data-theme" // Attribute applied to the <html> element
		};

		this.setState({
			theme: "light" // 'light' or 'dark'
		});
	}

	mount() {
		this.listen("click", this.handleToggleClick);

		// A page can have several toggles, e.g. in the header and in the mobile menu
		this.on("theme:change", this.handleThemeChange);

		// 1. Check local storage
		const storedTheme = this.getStoredTheme();

		if (storedTheme) {
			this.setState({ theme: storedTheme });
		} else {
			// 2. Check system preference if no stored preference
			const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
			if (prefersDark.matches) {
				this.setState({ theme: this.options.darkThemeName });
			} else {
				this.setState({ theme: this.options.lightThemeName });
			}

			// Optional: listen to system preference changes dynamically
			this.listen(prefersDark, "change", (e) => {
				// Only auto-switch if the user hasn't explicitly set a preference
				if (!this.getStoredTheme()) {
					this.setState({ theme: e.matches ? this.options.darkThemeName : this.options.lightThemeName });
				}
			});
		}
	}

	/** Browsers throw an error if the user has blocked the storage. */
	getStoredTheme() {
		try {
			return localStorage.getItem(this.options.storageKey);
		} catch (err) {
			return null;
		}
	}

	handleThemeChange({ storageKey, theme }) {
		if (storageKey === this.options.storageKey) this.setState({ theme });
	}

	handleToggleClick(e) {
		e.preventDefault();
		const newTheme = this.state.theme === this.options.lightThemeName
			? this.options.darkThemeName
			: this.options.lightThemeName;

		// Reaches this toggle too
		this.emit("theme:change", { storageKey: this.options.storageKey, theme: newTheme });

		// Save to local storage
		try {
			localStorage.setItem(this.options.storageKey, newTheme);
		} catch (err) {
			console.warn("ThemeToggle: Could not save to localStorage.", err);
		}
	}

	stateChange(stateChanges) {
		if ('theme' in stateChanges) {
			const { theme } = stateChanges;

			document.documentElement.setAttribute(this.options.themeAttribute, theme);

			// Update button visual state if needed (e.g., swapping SVG icons)
			if (theme === this.options.darkThemeName) {
				this.element.setAttribute('aria-label', 'Switch to light mode');
				this.element.setAttribute('title', 'Switch to light mode');
			} else {
				this.element.setAttribute('aria-label', 'Switch to dark mode');
				this.element.setAttribute('title', 'Switch to dark mode');
			}
		}
	}
}

gia.register(ThemeToggle);

/*
========================================
EXPECTED HTML
========================================

<button data-component="ThemeToggle" aria-label="Toggle dark mode" title="Toggle dark mode">
  <span class="icon-light" aria-hidden="true">☀️</span>
  <span class="icon-dark" aria-hidden="true">🌙</span>
</button>

Suggested SCSS (For the whole site):

:root {
  --bg-color: #ffffff;
  --text-color: #000000;
}

:root[data-theme="dark"] {
  --bg-color: #121212;
  --text-color: #ffffff;
}

body {
  background-color: var(--bg-color);
  color: var(--text-color);
  transition: background-color 0.3s ease, color 0.3s ease;
}

// For the button itself:
button[data-component="ThemeToggle"] {
  &:focus-visible {
    outline: 2px solid var(--form-control-color, #007bff);
    outline-offset: 2px;
    border-radius: 4px;
  }

  .icon-light { display: none; }
  .icon-dark { display: block; }

  &[data-theme="dark"] {
    .icon-light { display: block; }
    .icon-dark { display: none; }
  }
}
*/
