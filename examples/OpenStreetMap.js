class OpenStreetMap extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			locations: [], // Array of objects like: { lat: 51.505, lng: -0.09, title: "London" }
			centerCoords: null, // { lat: 51.505, lng: -0.09 }
			initialZoomLevel: 13,
			useAnimatedDot: false,
		};
	}

	async require() {
		// Delay initialization until the map container is near the viewport
		// and the main thread is idle (meaning other components have initialized)
		await new Promise((resolve) => {
			const initWhenIdle = () => {
				if ("requestIdleCallback" in window) {
					window.requestIdleCallback(resolve);
				} else {
					setTimeout(resolve, 0);
				}
			};

			const intersectionCallback = (entries) => {
				if (entries[0].isIntersecting) {
					this.unobserveIntersection(this.element, intersectionCallback);
					initWhenIdle();
				}
			};
			this.observeIntersection(this.element, intersectionCallback);
		});

		// Asynchronously load the Leaflet script and style
		try {
			await Promise.all([this.loadScript("leaflet-js", "L"), this.loadStyle("leaflet-css")]);
		} catch (error) {
			console.error("OpenStreetMap: Failed to load Leaflet.", error);
		}
	}

	mount() {
		if (typeof window.L === "undefined") {
			console.error("OpenStreetMap: Leaflet (L) is not defined on window.");
			return;
		}

		let center = this.options.centerCoords;

		if (!center) {
			if (this.options.locations && this.options.locations.length > 0) {
				// Calculate center from locations
				let sumLat = 0;
				let sumLng = 0;
				for (let i = 0; i < this.options.locations.length; i++) {
					sumLat += this.options.locations[i].lat;
					sumLng += this.options.locations[i].lng;
				}
				center = {
					lat: sumLat / this.options.locations.length,
					lng: sumLng / this.options.locations.length,
				};
			} else {
				// Default fallback center (e.g., somewhere generic if no locations provided)
				center = { lat: 0, lng: 0 };
				console.warn("OpenStreetMap: No centerCoords or locations provided. Defaulting to [0, 0].");
			}
		}

		// Initialize map
		this.map = L.map(this.element).setView([center.lat, center.lng], this.options.initialZoomLevel);
		this.map.attributionControl.setPrefix(false);

		// Add OpenStreetMap tile layer
		L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
			attribution:
				'<details class="osm-attribution-details"><summary class="osm-attribution-summary" title="Attribution"><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></summary><span class="osm-attribution-text">&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors</span></details>',
		}).addTo(this.map);

		// Add markers
		if (this.options.locations && this.options.locations.length > 0) {
			for (let i = 0; i < this.options.locations.length; i++) {
				const loc = this.options.locations[i];
				let marker;

				if (this.options.useAnimatedDot) {
					const animatedIcon = L.divIcon({
						className: "custom-animated-dot-icon",
						html: '<div class="animated-dot"><div class="middle-dot"></div><div class="signal"></div><div class="signal2"></div></div>',
						iconSize: [20, 20],
						iconAnchor: [10, 10],
						popupAnchor: [0, -10],
					});
					marker = L.marker([loc.lat, loc.lng], { icon: animatedIcon, title: loc.title || "" }).addTo(this.map);
				} else {
					marker = L.marker([loc.lat, loc.lng], { alt: loc.title || "", title: loc.title || "" }).addTo(this.map);
				}

				if (loc.title) {
					// Prevent XSS by using a text node rather than a raw HTML string
					const popupDiv = document.createElement("div");
					popupDiv.textContent = loc.title;
					marker.bindPopup(popupDiv);
				}
			}
		}
	}

	unmount() {
		if (this.map) {
			this.map.remove();
			this.map = null;
		}
	}
}

gia.register(OpenStreetMap, { priority: -50 });
