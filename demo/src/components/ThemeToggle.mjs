export default {
	name: "ThemeToggle",
	description: "Switches between a light and a dark theme and remembers the choice. Until there is one, it follows the system.",
	keywords: "dark mode light mode",
	notes: [
		"Emits `theme:change` with `{ storageKey, theme }` on the event bus. Other toggles with the same `storageKey` follow it.",
	],
	layout: "center",
	height: 320,
	hint: "This only changes the preview. The switch in the navigation is the same component with another storageKey.",
	options: {
		storageKey: { default: "site-theme", description: "Where the choice is stored in localStorage. Toggles with the same key stay in step." },
		themeAttribute: { default: "data-theme", description: "The attribute of the html element that the SCSS reacts to." },
		lightThemeName: { default: "light", description: "Its value in the light theme." },
		darkThemeName: { default: "dark", description: "Its value in the dark theme." },
	},
	presets: [{ name: "Default", options: {} }],
	html: `<button type="button" data-component="ThemeToggle" {{options}} aria-label="Toggle dark mode">
	<svg class="icon-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
	<svg class="icon-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>
</button>`,
};
