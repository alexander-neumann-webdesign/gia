const places = [
	{ lat: 51.505, lng: -0.09, title: "London" },
	{ lat: 51.51, lng: -0.12, title: "Another place" },
];

export default {
	name: "OpenStreetMap",
	description: "A light map made of images, with markers and popups. Works without WebGL.",
	icon: `<path class="soft" d="m14 14 22-6 24 6 22-6v42l-22 6-24-6-22 6z"/><path d="m14 14 22-6 24 6 22-6v42l-22 6-24-6-22 6zM36 8v42M60 14v42"/><path d="M14 38c10-8 16 4 22-2s12-10 24-2 14 0 22-4" stroke-dasharray="3 4"/><path class="af" d="M50 16a8 8 0 0 1 8 8c0 6-8 13-8 13s-8-7-8-13a8 8 0 0 1 8-8z"/>`,
	layout: "full",
	height: 460,
	hint: "A click on a marker shows its name. The tiles come from openstreetmap.org.",
	library: "Leaflet",
	assets: [
		{ type: "style", id: "leaflet-css", url: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", integrity: "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" },
		{ type: "script", id: "leaflet-js", url: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", integrity: "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" },
	],
	options: {
		useAnimatedDot: { default: false, description: "Pulsing dots instead of the markers of Leaflet." },
		initialZoomLevel: { default: 13, min: 1, max: 19, step: 1, description: "1 shows the whole world, 19 single houses." },
		centerCoords: { default: null, type: "json", rows: 1, description: "An object with lat and lng. Without it, the middle of the markers." },
		locations: { default: [], type: "json", rows: 4, description: "The markers: objects with lat, lng and title." },
	},
	styles: {
		"--map-height": { default: 400, min: 200, max: 900, step: 10, unit: "px", description: "The map needs one, otherwise nothing can be seen." },
		"--dot-size": { default: 16, min: 8, max: 48, step: 2, unit: "px", description: "Size of the animated dots." },
	},
	presets: [
		{ name: "Animated dots", options: { useAnimatedDot: true, initialZoomLevel: 12, locations: places } },
		{ name: "Markers", options: { locations: places } },
	],
	html: `<div data-component="OpenStreetMap" {{options}}></div>`,
};
