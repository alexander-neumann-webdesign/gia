const cities = [
	{ lng: 12.5503, lat: 55.666, title: "Copenhagen" },
	{ lng: -21.94, lat: 64.147, title: "Reykjavík" },
	{ lng: 18.4241, lat: -33.9249, title: "Cape Town" },
];

export default {
	name: "MapLibreMap",
	description: "A map that is drawn by the graphics card, flat or as a globe, with markers and popups.",
	icon: `<circle class="soft" cx="48" cy="32" r="24"/><circle cx="48" cy="32" r="24"/><path d="M24 32h48M48 8c-14 14-14 34 0 48M48 8c14 14 14 34 0 48M28 19c12 6 28 6 40 0M28 45c12-6 28-6 40 0"/><path class="af" d="M62 14a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7z"/>`,
	layout: "full",
	height: 480,
	hint: "A click on a marker shows its name. The tiles come from openstreetmap.org.",
	library: "MapLibre GL",
	assets: [
		{ type: "style", id: "maplibre-css", url: "https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css" },
		{ type: "script", id: "maplibre-js", url: "https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js" },
	],
	options: {
		projection: { default: null, choices: [null, "mercator", "globe"], description: "A globe turns into a flat map when zoomed in." },
		initialZoomLevel: { default: 1, min: 0, max: 18, step: 0.5, description: "0 shows the whole world, 18 single houses." },
		centerCoords: { default: null, type: "json", rows: 1, description: "Longitude and latitude, e.g. [12.55, 55.67]. Without it, the middle of the markers." },
		locations: { default: [], type: "json", rows: 6, description: "The markers: objects with lng, lat and title, or only [lng, lat]." },
	},
	undocumented: ["mapStyle"],
	more: "Also mapStyle, the style of the map in the format of MapLibre. The default uses the tiles of OpenStreetMap.",
	styles: {
		"--map-height": { default: 420, min: 200, max: 900, step: 10, unit: "px", description: "The map needs one, otherwise nothing can be seen." },
	},
	presets: [
		{ name: "Globe", options: { projection: "globe", initialZoomLevel: 1.5, locations: cities } },
		{ name: "City", options: { initialZoomLevel: 11, locations: cities.slice(0, 1) } },
	],
	html: `<div data-component="MapLibreMap" {{options}}></div>`,
};
