const cities = [
	{ lng: 16.3738, lat: 48.2082, title: "Vienna" },
	{ lng: -74.006, lat: 40.7128, title: "New York" },
	{ lng: 77.5946, lat: 12.9716, title: "Bengaluru" },
];

export default {
	name: "MapLibreMap",
	description: "A map that is drawn by the graphics card, flat or as a globe, with markers and popups.",
	keywords: "store locator locations pins 3d",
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
		centerCoords: { default: null, type: "json", rows: 1, description: "Longitude and latitude, e.g. [16.37, 48.21]. Without it, the middle of the markers." },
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
