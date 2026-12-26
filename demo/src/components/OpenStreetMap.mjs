const places = [
	{ lat: 48.2082, lng: 16.3738, title: "Vienna" },
	{ lat: 48.2, lng: 16.35, title: "Another place" },
];

export default {
	name: "OpenStreetMap",
	description: "A light map made of images, with markers and popups. Works without WebGL.",
	keywords: "leaflet store locator locations pins",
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
