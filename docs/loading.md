# Loading libraries

A `Component` can load scripts and stylesheets before it is mounted. A page without the component doesn't load them.

```javascript
class Gallery extends Component {
	async require() {
		await Promise.all([
			this.loadScript("https://cdn.example.com/swiper.min.js", "Swiper"),
			this.loadStyle("https://cdn.example.com/swiper.min.css"),
		]);
	}

	mount() {
		this.swiper = new window.Swiper(this.element);
	}

	unmount() {
		this.swiper.destroy();
	}
}
```

- `loadScript()` takes the name of the global variable that the script creates as its second argument. If it exists already, nothing is loaded. The promise resolves to it, or to `true` without a name.
- Every file is loaded once, no matter how many components ask for it.
- If a file can't be loaded, the promise is rejected. In `require()`, this means that the error is logged and the component isn't mounted. The next attempt loads the file again.
- Both also work outside of `require()`, for example after a click.

With a bundler, `await import("swiper")` in `require()` does the same for packages.

Nano has neither `Component` nor these methods. In Mini, both are there.

## Tags in the HTML

Instead of a URL, both methods take the ID of a tag. With `data-src` and `data-href`, the browser doesn't load the file until a component asks for it:

```html
<script id="swiper-js" data-src="https://cdn.example.com/swiper.min.js"></script>
<link id="swiper-css" rel="stylesheet" data-href="https://cdn.example.com/swiper.min.css">
```

```javascript
await Promise.all([this.loadScript("swiper", "Swiper"), this.loadStyle("swiper")]);
```

If there is no tag with that ID, Gia tries it with `-js` for scripts and `-css` for stylesheets. These are the IDs that [WordPress](integrations.md#load-libraries-on-demand) gives its files.

Tags with a normal `src` or `href` work too. If the file has been loaded already, the promise resolves at once.
