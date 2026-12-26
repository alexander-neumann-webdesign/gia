# Integrations

## WordPress

Copy a build and your components into the theme, and enqueue them:

```php
add_action('wp_enqueue_scripts', function () {
	$js = get_template_directory_uri() . '/js';

	wp_enqueue_script('gia', "$js/gia.mini.umd.js", [], null, true);
	wp_enqueue_script('counter', "$js/Counter.js", ['gia'], null, true);
	wp_add_inline_script('counter', 'gia.loadComponents();');
});
```

The markup comes from a template. Escape options with `esc_attr()`:

```php
<div data-component="Slider" data-options="<?= esc_attr(wp_json_encode(['speed' => 500])) ?>">
```

Every [example](examples/readme.md) has a template part like that.

### Load libraries on demand

WordPress adds `-js` and `-css` to the handle of a file to get the ID of its tag. [`loadScript()` and `loadStyle()`](loading.md#tags-in-the-html) know that, so the handle is enough:

```php
wp_enqueue_script('swiper', 'https://cdn.example.com/swiper.min.js');
```

```javascript
await this.loadScript("swiper", "Swiper");
```

The browser still loads the file on every page. To leave that to the component, turn `src` into `data-src`:

```php
add_filter('script_loader_tag', function ($tag, $handle) {
	return $handle === 'swiper' ? str_replace(' src=', ' data-src=', $tag) : $tag;
}, 10, 2);
```

## Swup

[Swup](https://swup.js.org) replaces a part of the page instead of loading a new one. Destroy the components before that, and mount the new ones after it:

```javascript
import { loadComponents, removeComponents } from "gia";
import Swup from "swup";

const swup = new Swup({ containers: ["#swup"] });
const container = () => document.querySelector("#swup");

loadComponents();
swup.hooks.before("content:replace", () => removeComponents(container()));
swup.hooks.on("content:replace", () => loadComponents(container()));
```

Other libraries of this kind, such as Barba.js and Turbo, work the same way with their own events. With [automatic mounting](mounting.md#mount-automatically) none of this is necessary.

## Lenis

[Lenis](https://github.com/darkroomengineering/lenis) scrolls smoothly. If there is an instance in `window.lenis`, `observeScroll()` uses its position and also gets its velocity:

```javascript
import Lenis from "lenis";

window.lenis = new Lenis({ autoRaf: true });
loadComponents();
```

```javascript
class Parallax extends Component {
	mount() {
		this.observeScroll(({ scroll, velocity }) => {
			this.element.style.transform = `translateY(${scroll * 0.5}px) skewY(${velocity * 0.05}deg)`;
		});
	}
}
```

Set `window.lenis` before you mount components. Gia only looks for it when the first of them calls `observeScroll()`.
