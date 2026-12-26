<!-- Built by scripts/docs.mjs from demo/src/components/OpenStreetMap.mjs and examples/OpenStreetMap.php. Run `npm run build:docs` instead of editing it. -->

# OpenStreetMap

A light map made of images, with markers and popups. Works without WebGL.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/OpenStreetMap.html) · Files: [OpenStreetMap.js](../../examples/OpenStreetMap.js), [OpenStreetMap.scss](../../examples/OpenStreetMap.scss), [OpenStreetMap.php](../../examples/OpenStreetMap.php) · [How to use an example](readme.md#use-an-example)

**Needs** Leaflet, which is loaded on demand. Put the [tags of the library](#library) on the page.

## Markup

```html
<div data-component="OpenStreetMap" data-options='{"useAnimatedDot":true,"initialZoomLevel":12,"locations":[{"lat":48.2082,"lng":16.3738,"title":"Vienna"},{"lat":48.2,"lng":16.35,"title":"Another place"}]}'></div>
```

## Library

Once per page. The component turns `data-src` and `data-href` into `src` and `href` when it needs the files.

```html
<link id="leaflet-css" rel="stylesheet" data-href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<script id="leaflet-js" data-src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `useAnimatedDot` | boolean | `false` | Pulsing dots instead of the markers of Leaflet. |
| `initialZoomLevel` | number | `13` | 1 shows the whole world, 19 single houses. |
| `centerCoords` | any or `null` | `null` | An object with lat and lng. Without it, the middle of the markers. |
| `locations` | array | `[]` | The markers: objects with lat, lng and title. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-use-animated-dot`. Lists only work as JSON.

## Custom properties

| Property | Default | Description |
| --- | --- | --- |
| `--map-height` | `400px` | The map needs one, otherwise nothing can be seen. |
| `--dot-size` | `16px` | Size of the animated dots. |

## Variants

**Markers**: `data-options='{"locations":[{"lat":48.2082,"lng":16.3738,"title":"Vienna"},{"lat":48.2,"lng":16.35,"title":"Another place"}]}'`

## WordPress

From the head of `examples/OpenStreetMap.php`:

```text
Map with markers, drawn from images

get_template_part('template-parts/osm-map', null, [
    'locations' => [
        ['lat' => 48.2082, 'lng' => 16.3738, 'title' => 'Vienna'],
    ],
]);
```
