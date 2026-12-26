<!-- Built by scripts/docs.mjs from demo/src/components/MapLibreMap.mjs and examples/MapLibreMap.php. Run `npm run build:docs` instead of editing it. -->

# MapLibreMap

A map that is drawn by the graphics card, flat or as a globe, with markers and popups.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/MapLibreMap.html) · Files: [MapLibreMap.js](../../examples/MapLibreMap.js), [MapLibreMap.scss](../../examples/MapLibreMap.scss), [MapLibreMap.php](../../examples/MapLibreMap.php) · [How to use an example](readme.md#use-an-example)

**Needs** MapLibre GL, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<div data-component="MapLibreMap" data-options='{"projection":"globe","initialZoomLevel":1.5,"locations":[{"lng":16.3738,"lat":48.2082,"title":"Vienna"},{"lng":-74.006,"lat":40.7128,"title":"New York"},{"lng":77.5946,"lat":12.9716,"title":"Bengaluru"}]}'></div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<link id="maplibre-css" rel="stylesheet" data-href="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css">
<script id="maplibre-js" data-src="https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js"></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `projection` | `null`, `"mercator"`, `"globe"` | `null` | A globe turns into a flat map when zoomed in. |
| `initialZoomLevel` | number | `1` | 0 shows the whole world, 18 single houses. |
| `centerCoords` | any or `null` | `null` | Longitude and latitude, e.g. [16.37, 48.21]. Without it, the middle of the markers. |
| `locations` | array | `[]` | The markers: objects with lng, lat and title, or only [lng, lat]. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-projection`. Lists only work as JSON.

Also mapStyle, the style of the map in the format of MapLibre. The default uses the tiles of OpenStreetMap.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--map-height` | `420px` | The map needs one, otherwise nothing can be seen. |

## Variants

**City**: `data-options='{"initialZoomLevel":11,"locations":[{"lng":16.3738,"lat":48.2082,"title":"Vienna"}]}'`

## WordPress

From the head of `examples/MapLibreMap.php`:

```text
Map with markers

get_template_part('template-parts/map', null, [
    'locations' => [
        ['lng' => 16.3738, 'lat' => 48.2082, 'title' => 'Vienna'],
    ],
]);
```
