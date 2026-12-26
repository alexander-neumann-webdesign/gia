export default {
	name: "Toaster",
	description: "Short messages that stack up in a corner and disappear on their own. Hover to spread them out, swipe to dismiss one.",
	keywords: "notification snackbar alert",
	notes: [
		'Listens for the event `toast` on the event bus: `gia.eventbus.emit("toast", { title, description, type, duration, closeButton })`. All of them are optional, and `type` is `"default"`, `"success"`, `"error"` or `"info"`.',
		"Toasts only fade in and out if the visitor prefers reduced motion.",
	],
	layout: "row",
	height: 440,
	options: {
		duration: { default: 4000, min: 500, max: 15000, step: 500, unit: "ms", live: true, description: "Time until a toast disappears. Each toast can set its own." },
		maxVisible: { default: 3, min: 1, max: 8, step: 1, live: true, description: "How many can be seen at once." },
		gap: { default: 14, min: 0, max: 48, step: 1, unit: "px", live: true, description: "Space between them while the list is spread out." },
		expandOnHover: { default: true, description: "Spreads the list out while the pointer or the focus is on it." },
		closeButton: { default: false, live: true, description: "Adds a button to close each toast." },
		swipeThreshold: { default: 50, min: 10, max: 300, step: 10, unit: "px", live: true, description: "How far a toast has to be swiped to go." },
		swipeVelocity: { default: 0.11, min: 0.01, max: 1, step: 0.01, unit: "px/ms", live: true, description: "Faster than that, and a shorter swipe is enough." },
	},
	styles: {
		"--toaster-width": { default: 356, min: 200, max: 560, step: 4, unit: "px", description: "Width of the toasts." },
		"--toaster-edge": { default: 24, min: 0, max: 80, step: 4, unit: "px", description: "Distance from the corner." },
		"--lift-amount": { default: 14, min: 0, max: 40, step: 1, unit: "px", description: "How far each toast in the stack looks out behind the one before." },
	},
	presets: [
		{ name: "Default", options: {} },
		{ name: "Until closed", options: { duration: 15000, closeButton: true } },
	],
	html: `<!-- Any script can add a toast -->
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Link copied' })">Message</button>
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Changes saved', description: 'They are online in a few seconds.', type: 'success' })">Success</button>
<button type="button" class="btn" onclick="gia.eventbus.emit('toast', { title: 'Upload failed', description: 'The file is larger than 20 MB.', type: 'error' })">Error</button>

<!-- Once per page -->
<ol class="gia-toaster" data-component="Toaster" {{options}}></ol>`,
};
